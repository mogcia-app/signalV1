export const SNS_OPTIONS = [
  { value: 'instagram', label: 'Instagram', color: 'bg-pink-500' },
  { value: 'x', label: 'X (Twitter)', color: 'bg-black' },
  { value: 'tiktok', label: 'TikTok', color: 'bg-black' },
  { value: 'youtube', label: 'YouTube', color: 'bg-red-500' }
] as const

export const SNS_LABELS = {
  instagram: 'Instagram',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  youtube: 'YouTube'
} as const

export const PLAN_LABELS = {
  trial: 'お試しプラン',
  annual: '年間プラン'
} as const

export const USAGE_LABELS = {
  solo: '個人利用',
  team: 'チーム利用'
} as const

export const STATUS_LABELS = {
  active: 'アクティブ',
  inactive: '非アクティブ',
  suspended: '停止中'
} as const

export const STATUS_COLORS = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-800',
  suspended: 'bg-red-100 text-red-800'
} as const
