/**
 * パスワードポリシー管理
 * セキュリティ強化のためのパスワード検証と生成
 */

export interface PasswordPolicy {
  minLength: number
  maxLength: number
  requireUppercase: boolean
  requireLowercase: boolean
  requireNumbers: boolean
  requireSpecialChars: boolean
  forbiddenPatterns: string[]
  maxConsecutiveChars: number
  passwordHistory: number // 過去N個のパスワードと重複禁止
}

export interface PasswordValidationResult {
  isValid: boolean
  score: number // 0-100
  errors: string[]
  warnings: string[]
  suggestions: string[]
}

// デフォルトのパスワードポリシー
export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 12,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  forbiddenPatterns: [
    'password',
    '123456',
    'admin',
    'qwerty',
    'letmein',
    'welcome',
    'monkey',
    'dragon',
    'master',
    'hello',
    'login',
    'welcome123',
    'password123',
    'admin123'
  ],
  maxConsecutiveChars: 3,
  passwordHistory: 5
}

// 管理者用のパスワードポリシー（既存パスワードとの互換性を考慮）
export const ADMIN_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 6, // 既存パスワードとの互換性のため6文字に緩和
  maxLength: 128,
  requireUppercase: false, // 既存パスワードとの互換性のためfalseに変更
  requireLowercase: false, // 既存パスワードとの互換性のためfalseに変更
  requireNumbers: false, // 既存パスワードとの互換性のためfalseに変更
  requireSpecialChars: false, // 既存パスワードとの互換性のためfalseに変更
  forbiddenPatterns: [
    'password',
    '123456',
    'admin',
    'qwerty',
    'letmein',
    'welcome',
    'monkey',
    'dragon',
    'master',
    'hello',
    'login',
    'welcome123',
    'password123',
    'admin123'
  ],
  maxConsecutiveChars: 3,
  passwordHistory: 5
}

/**
 * パスワードを検証する
 */
export function validatePassword(
  password: string,
  policy: PasswordPolicy = DEFAULT_PASSWORD_POLICY,
  userInfo?: { email?: string; displayName?: string }
): PasswordValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  const suggestions: string[] = []
  let score = 0

  // 長さチェック
  if (password.length < policy.minLength) {
    errors.push(`パスワードは${policy.minLength}文字以上である必要があります`)
  } else if (password.length > policy.maxLength) {
    errors.push(`パスワードは${policy.maxLength}文字以下である必要があります`)
  } else {
    score += 20
  }

  // 大文字チェック
  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('大文字を含む必要があります')
  } else if (policy.requireUppercase) {
    score += 15
  }

  // 小文字チェック
  if (policy.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('小文字を含む必要があります')
  } else if (policy.requireLowercase) {
    score += 15
  }

  // 数字チェック
  if (policy.requireNumbers && !/\d/.test(password)) {
    errors.push('数字を含む必要があります')
  } else if (policy.requireNumbers) {
    score += 15
  }

  // 特殊文字チェック
  if (policy.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('特殊文字を含む必要があります')
  } else if (policy.requireSpecialChars) {
    score += 15
  }

  // 禁止パターンチェック
  const lowerPassword = password.toLowerCase()
  const forbiddenFound = policy.forbiddenPatterns.some(pattern => 
    lowerPassword.includes(pattern.toLowerCase())
  )
  if (forbiddenFound) {
    errors.push('一般的すぎるパスワードは使用できません')
  } else {
    score += 10
  }

  // ユーザー情報との重複チェック
  if (userInfo) {
    if (userInfo.email && lowerPassword.includes(userInfo.email.split('@')[0].toLowerCase())) {
      errors.push('メールアドレスの一部を含むパスワードは使用できません')
    }
    if (userInfo.displayName && lowerPassword.includes(userInfo.displayName.toLowerCase())) {
      errors.push('表示名を含むパスワードは使用できません')
    }
  }

  // 連続文字チェック
  if (hasConsecutiveChars(password, policy.maxConsecutiveChars)) {
    warnings.push(`${policy.maxConsecutiveChars}文字以上の連続文字は避けてください`)
    score -= 5
  }

  // 文字の多様性チェック
  const uniqueChars = new Set(password).size
  if (uniqueChars < password.length * 0.5) {
    warnings.push('より多様な文字を使用してください')
    score -= 5
  }

  // スコア調整
  if (password.length >= 16) score += 10
  if (password.length >= 20) score += 5

  // 提案の生成
  if (score < 50) {
    suggestions.push('より長いパスワードを使用してください')
    suggestions.push('数字と特殊文字を組み合わせてください')
  }
  if (password.length < 16) {
    suggestions.push('16文字以上のパスワードを推奨します')
  }

  return {
    isValid: errors.length === 0,
    score: Math.max(0, Math.min(100, score)),
    errors,
    warnings,
    suggestions
  }
}

/**
 * 連続文字をチェックする
 */
function hasConsecutiveChars(password: string, maxConsecutive: number): boolean {
  let consecutiveCount = 1
  for (let i = 1; i < password.length; i++) {
    if (password[i] === password[i - 1]) {
      consecutiveCount++
      if (consecutiveCount > maxConsecutive) {
        return true
      }
    } else {
      consecutiveCount = 1
    }
  }
  return false
}

/**
 * セキュアなパスワードを生成する
 */
export function generateSecurePassword(
  length: number = 16,
  includeSpecialChars: boolean = true
): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const specialChars = '!@#$%^&*()_+-=[]{}|;:,.<>?'
  
  let charset = lowercase + uppercase + numbers
  if (includeSpecialChars) {
    charset += specialChars
  }
  
  let password = ''
  
  // 最低要件を満たすように文字を選択
  password += lowercase[Math.floor(Math.random() * lowercase.length)]
  password += uppercase[Math.floor(Math.random() * uppercase.length)]
  password += numbers[Math.floor(Math.random() * numbers.length)]
  if (includeSpecialChars) {
    password += specialChars[Math.floor(Math.random() * specialChars.length)]
  }
  
  // 残りの文字をランダムに選択
  for (let i = password.length; i < length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)]
  }
  
  // パスワードをシャッフル
  return password.split('').sort(() => Math.random() - 0.5).join('')
}

/**
 * パスワードの強度を評価する
 */
export function getPasswordStrength(score: number): {
  level: 'weak' | 'fair' | 'good' | 'strong' | 'very-strong'
  color: string
  label: string
} {
  if (score < 20) {
    return { level: 'weak', color: 'text-red-600', label: '弱い' }
  } else if (score < 40) {
    return { level: 'fair', color: 'text-orange-600', label: '普通' }
  } else if (score < 60) {
    return { level: 'good', color: 'text-yellow-600', label: '良い' }
  } else if (score < 80) {
    return { level: 'strong', color: 'text-blue-600', label: '強い' }
  } else {
    return { level: 'very-strong', color: 'text-green-600', label: '非常に強い' }
  }
}
