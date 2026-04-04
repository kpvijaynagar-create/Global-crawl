import type { DemandTier } from '@/lib/types'
import clsx from 'clsx'

interface Props {
  tier: DemandTier
  size?: 'sm' | 'md' | 'lg'
}

export function TierBadge({ tier, size = 'md' }: Props) {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded border',
        `tier-${tier}`,
        size === 'sm' && 'text-xs px-1.5 py-0.5',
        size === 'md' && 'text-xs px-2 py-0.5',
        size === 'lg' && 'text-sm px-3 py-1',
      )}
    >
      {tier}
    </span>
  )
}
