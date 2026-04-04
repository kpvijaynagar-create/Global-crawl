import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0a0e1a',
        surface: '#111827',
        'surface-2': '#1a2235',
        border: '#1e2d45',
        accent: '#3b82f6',
      },
    },
  },
  plugins: [],
}

export default config
