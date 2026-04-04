import type { DemandTier } from '@/lib/types'

interface Props {
  score: number
  tier: DemandTier
  height?: number
}

export function ScoreBar({ score, tier, height = 4 }: Props) {
  return (
    <div className="w-full rounded-full overflow-hidden" style={{ height, background: 'var(--surface-2)' }}>
      <div
        className={`h-full rounded-full transition-all score-bar-fill-${tier}`}
        style={{ width: `${score}%` }}
      />
    </div>
  )
}
