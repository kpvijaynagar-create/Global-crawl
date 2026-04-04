import type { SignalType } from '@/lib/types'
import {
  Users, Handshake, FileText, Merge, TrendingUp,
  UserPlus, DollarSign, Building2, CheckSquare, Newspaper
} from 'lucide-react'

const ICONS: Record<SignalType, React.ElementType> = {
  hiring: Users,
  jv_announcement: Handshake,
  regulatory_filing: FileText,
  merger_acquisition: Merge,
  expansion_announcement: TrendingUp,
  leadership_hire: UserPlus,
  funding_round: DollarSign,
  lease_registered: Building2,
  govt_approval: CheckSquare,
  news_mention: Newspaper,
}

const COLORS: Record<SignalType, string> = {
  hiring: '#3b82f6',
  jv_announcement: '#8b5cf6',
  regulatory_filing: '#06b6d4',
  merger_acquisition: '#f97316',
  expansion_announcement: '#22c55e',
  leadership_hire: '#a78bfa',
  funding_round: '#eab308',
  lease_registered: '#22c55e',
  govt_approval: '#06b6d4',
  news_mention: '#64748b',
}

interface Props {
  type: SignalType
  size?: number
}

export function SignalIcon({ type, size = 14 }: Props) {
  const Icon = ICONS[type] || Newspaper
  return <Icon size={size} style={{ color: COLORS[type] || '#64748b', flexShrink: 0 }} />
}
