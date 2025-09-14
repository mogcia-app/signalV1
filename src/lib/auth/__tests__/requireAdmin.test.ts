/**
 * requireAdmin関数のユニットテスト
 */

import { NextRequest } from 'next/server'
import { requireAdmin } from '../requireAdmin'

// モック設定
jest.mock('@/lib/firebase/admin', () => ({
  adminAuth: {
    verifyIdToken: jest.fn()
  }
}))

import { adminAuth } from '@/lib/firebase/admin'

const mockAdminAuth = adminAuth as jest.Mocked<typeof adminAuth>

describe('requireAdmin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('正常系', () => {
    it('有効な管理者トークンで成功する', async () => {
      // Arrange
      const mockDecodedToken = {
        uid: 'test-uid',
        email: 'admin@example.com',
        role: 'admin'
      }
      mockAdminAuth.verifyIdToken.mockResolvedValue(mockDecodedToken as any)

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect(result).toEqual({
        uid: 'test-uid',
        email: 'admin@example.com',
        role: 'admin'
      })
      expect(mockAdminAuth.verifyIdToken).toHaveBeenCalledWith('valid-token')
    })
  })

  describe('異常系', () => {
    it('Authorizationヘッダーがない場合にエラーを返す', async () => {
      // Arrange
      const request = new NextRequest('http://localhost:3000/api/test')

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('missing_token')
        expect(result.message).toBe('認証トークンが必要です')
        expect(result.status).toBe(401)
      }
    })

    it('Bearerプレフィックスがない場合にエラーを返す', async () => {
      // Arrange
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Invalid valid-token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('missing_token')
        expect(result.message).toBe('認証トークンが必要です')
        expect(result.status).toBe(401)
      }
    })

    it('空のトークンの場合にエラーを返す', async () => {
      // Arrange
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer '
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('missing_token')
        expect(result.message).toBe('認証トークンが無効です')
        expect(result.status).toBe(401)
      }
    })

    it('管理者権限がない場合にエラーを返す', async () => {
      // Arrange
      const mockDecodedToken = {
        uid: 'test-uid',
        email: 'user@example.com',
        role: 'user'
      }
      mockAdminAuth.verifyIdToken.mockResolvedValue(mockDecodedToken as any)

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('forbidden')
        expect(result.message).toBe('管理者権限が必要です')
        expect(result.status).toBe(403)
      }
    })

    it('トークンが期限切れの場合にエラーを返す', async () => {
      // Arrange
      const error = new Error('Token expired')
      ;(error as any).code = 'auth/id-token-expired'
      mockAdminAuth.verifyIdToken.mockRejectedValue(error)

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer expired-token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('invalid_token')
        expect(result.message).toBe('認証トークンの有効期限が切れています')
        expect(result.status).toBe(401)
      }
    })

    it('無効なトークンの場合にエラーを返す', async () => {
      // Arrange
      const error = new Error('Invalid token')
      ;(error as any).code = 'auth/invalid-id-token'
      mockAdminAuth.verifyIdToken.mockRejectedValue(error)

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer invalid-token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('invalid_token')
        expect(result.message).toBe('無効な認証トークンです')
        expect(result.status).toBe(401)
      }
    })

    it('その他のエラーの場合に内部エラーを返す', async () => {
      // Arrange
      const error = new Error('Unknown error')
      mockAdminAuth.verifyIdToken.mockRejectedValue(error)

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer token'
        }
      })

      // Act
      const result = await requireAdmin(request)

      // Assert
      expect('error' in result).toBe(true)
      if ('error' in result) {
        expect(result.error).toBe('internal_error')
        expect(result.message).toBe('認証処理中にエラーが発生しました')
        expect(result.status).toBe(500)
      }
    })
  })
})
