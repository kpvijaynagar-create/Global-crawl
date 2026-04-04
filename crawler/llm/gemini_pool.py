"""
Gemini API Round-Robin Pool
Distributes requests across up to N keys with per-key rate limit tracking.
"""
import time
import os
import logging
from threading import Lock
from typing import Optional
import google.generativeai as genai

logger = logging.getLogger(__name__)

class GeminiPool:
    def __init__(self):
        self.keys = self._load_keys()
        self.index = 0
        self.lock = Lock()
        # Track per-key backoff: {key_index: backoff_until_timestamp}
        self.backoff: dict[int, float] = {}
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

    def _load_keys(self) -> list[str]:
        keys = []
        for i in range(1, 11):  # supports up to 10 keys
            k = os.getenv(f"GEMINI_API_KEY_{i}")
            if k:
                keys.append(k)
        if not keys:
            # fallback to single key
            k = os.getenv("GEMINI_API_KEY")
            if k:
                keys.append(k)
        if not keys:
            raise ValueError("No Gemini API keys found. Set GEMINI_API_KEY_1 ... GEMINI_API_KEY_N")
        logger.info(f"GeminiPool initialized with {len(keys)} key(s)")
        return keys

    def _next_available_key(self) -> Optional[tuple[int, str]]:
        now = time.time()
        for _ in range(len(self.keys)):
            with self.lock:
                idx = self.index % len(self.keys)
                self.index += 1
            backoff_until = self.backoff.get(idx, 0)
            if now >= backoff_until:
                return idx, self.keys[idx]
        return None  # all keys in backoff

    def generate(self, prompt: str, retries: int = 3) -> Optional[str]:
        for attempt in range(retries):
            result = self._next_available_key()
            if result is None:
                wait = 60
                logger.warning(f"All Gemini keys in backoff. Waiting {wait}s...")
                time.sleep(wait)
                continue
            idx, key = result
            try:
                genai.configure(api_key=key)
                model = genai.GenerativeModel(self.model_name)
                # Free tier: 15 RPM across all keys — enforce 5s minimum gap
                time.sleep(5)
                response = model.generate_content(prompt)
                return response.text
            except Exception as e:
                err = str(e)
                if "429" in err or "quota" in err.lower() or "rate" in err.lower():
                    backoff_secs = 60 * (attempt + 1)
                    logger.warning(f"Key {idx} rate limited. Backing off {backoff_secs}s")
                    self.backoff[idx] = time.time() + backoff_secs
                else:
                    logger.error(f"Gemini key {idx} error: {err}")
                    if attempt == retries - 1:
                        raise
        return None

# Singleton
_pool: Optional[GeminiPool] = None

def get_pool() -> GeminiPool:
    global _pool
    if _pool is None:
        _pool = GeminiPool()
    return _pool
