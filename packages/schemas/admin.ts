import { z } from 'zod'

// 管理者ユーザースキーマ
export const AdminUserSchema = z.object({
  uid: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().optional(),
  role: z.enum(['admin', 'user']),
  status: z.enum(['active', 'inactive', 'suspended']),
  teamId: z.string().optional(),
  permissions: z.array(z.string()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
})

// PDCAサイクルスキーマ
export const PDCACycleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  period: z.string().min(1),
  startDate: z.date(),
  endDate: z.date(),
  salesPersonId: z.string().min(1),
  status: z.enum(['planning', 'executing', 'checking', 'acting', 'completed']),
  createdAt: z.date(),
  updatedAt: z.date(),
})

// PDCAアクションスキーマ
export const PDCActionSchema = z.object({
  pdcaCycleId: z.string().min(1),
  salesPersonId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  impact: z.enum(['low', 'medium', 'high']),
  effort: z.enum(['low', 'medium', 'high']),
  dueDate: z.date().optional(),
  assignedTo: z.string().optional(),
  actionItems: z.array(z.string()),
  expectedOutcome: z.string().optional(),
  relatedCheckId: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().min(1),
})

// セールスリードスキーマ
export const SalesLeadSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost']),
  source: z.string().optional(),
  assignedTo: z.string().optional(),
  value: z.number().positive().optional(),
  expectedCloseDate: z.date().optional(),
  notes: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  createdBy: z.string().min(1),
})

// ユーザー登録スキーマ
export const UserRegistrationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  plan: z.enum(['trial', 'annual']),
  usage: z.enum(['solo', 'team']),
  sns: z.array(z.enum(['instagram', 'x', 'tiktok', 'youtube'])).min(1),
})

// 管理者追加スキーマ
export const AdminAddSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(1),
  temporaryPassword: z.string().min(6),
})

// 型エクスポート
export type AdminUser = z.infer<typeof AdminUserSchema>
export type PDCACycle = z.infer<typeof PDCACycleSchema>
export type PDCAction = z.infer<typeof PDCActionSchema>
export type SalesLead = z.infer<typeof SalesLeadSchema>
export type UserRegistration = z.infer<typeof UserRegistrationSchema>
export type AdminAdd = z.infer<typeof AdminAddSchema>

