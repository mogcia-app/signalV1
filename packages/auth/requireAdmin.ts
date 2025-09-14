import { adminAuth } from '@/lib/firebase/admin'
import { AdminUser, AuthError } from './types'

export async function requireAdmin(req: Request): Promise<AdminUser> {
  const token = (req.headers.get('authorization') || '').split('Bearer ')[1]
  
  if (!token) {
    const error: AuthError = {
      code: 'UNAUTHORIZED',
      message: 'No authorization token provided'
    }
    throw error
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token, true)
    
    if (!decoded.admin && !decoded.roles?.includes('admin')) {
      const error: AuthError = {
        code: 'FORBIDDEN',
        message: 'User does not have admin privileges'
      }
      throw error
    }

    return {
      uid: decoded.uid,
      email: decoded.email || '',
      admin: decoded.admin || false,
      roles: decoded.roles || [],
      teamId: decoded.teamId || undefined,
      permissions: decoded.permissions || [],
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error) {
      throw error
    }
    
    const authError: AuthError = {
      code: 'INVALID_TOKEN',
      message: 'Invalid token',
      details: error
    }
    throw authError
  }
}

