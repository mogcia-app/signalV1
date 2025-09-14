import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { FieldValue } from 'firebase-admin/firestore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type AuthError = 'missing_token' | 'forbidden' | 'invalid'

function authErrorResponse(err: AuthError) {
  switch (err) {
    case 'missing_token':
      return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
    case 'forbidden':
      return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
    case 'invalid':
      return NextResponse.json({ error: '無効なトークンです' }, { status: 401 })
    default:
      return NextResponse.json({ error: '認証エラーが発生しました' }, { status: 401 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month' // month, quarter, year
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // 期間の計算
    let dateFilter: { start: Date; end: Date }
    const now = new Date()
    
    if (period === 'month') {
      dateFilter = {
        start: new Date(now.getFullYear(), now.getMonth(), 1),
        end: new Date(now.getFullYear(), now.getMonth() + 1, 0)
      }
    } else if (period === 'quarter') {
      const quarter = Math.floor(now.getMonth() / 3)
      dateFilter = {
        start: new Date(now.getFullYear(), quarter * 3, 1),
        end: new Date(now.getFullYear(), (quarter + 1) * 3, 0)
      }
    } else if (period === 'year') {
      dateFilter = {
        start: new Date(now.getFullYear(), 0, 1),
        end: new Date(now.getFullYear(), 11, 31)
      }
    } else {
      dateFilter = {
        start: startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1),
        end: endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0)
      }
    }

    // リードデータを取得
    const leadsSnapshot = await adminDb.collection('sales-leads').get()
    const leads = leadsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))

    // 期間内のリードをフィルタリング（createdAtが存在しない場合は除外）
    const filteredLeads = leads.filter(lead => {
      if (!lead.createdAt) return false
      try {
        const leadDate = new Date(lead.createdAt)
        return leadDate >= dateFilter.start && leadDate <= dateFilter.end
      } catch (error) {
        console.warn('Invalid date for lead:', lead.id, lead.createdAt)
        return false
      }
    })

    // KPI計算
    const totalLeads = filteredLeads.length
    const newLeads = filteredLeads.filter(lead => lead.status === 'new').length
    const qualifiedLeads = filteredLeads.filter(lead => lead.status === 'qualified').length
    const closedLeads = filteredLeads.filter(lead => lead.status === 'closed').length
    const lostLeads = filteredLeads.filter(lead => lead.status === 'lost').length
    
    const conversionRate = totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0
    const totalValue = filteredLeads.reduce((sum, lead) => sum + (lead.value || 0), 0)

    // ステータス別分析
    const statusAnalysis = {
      new: filteredLeads.filter(lead => lead.status === 'new').length,
      contacted: filteredLeads.filter(lead => lead.status === 'contacted').length,
      qualified: filteredLeads.filter(lead => lead.status === 'qualified').length,
      proposal: filteredLeads.filter(lead => lead.status === 'proposal').length,
      negotiation: filteredLeads.filter(lead => lead.status === 'negotiation').length,
      closed: filteredLeads.filter(lead => lead.status === 'closed').length,
      lost: filteredLeads.filter(lead => lead.status === 'lost').length
    }

    // ソース別分析
    const sourceAnalysis: Record<string, number> = {}
    filteredLeads.forEach(lead => {
      const source = lead.source || 'その他'
      sourceAnalysis[source] = (sourceAnalysis[source] || 0) + 1
    })

    // 担当者別分析
    const userAnalysis: Record<string, { leads: number; value: number; closed: number }> = {}
    filteredLeads.forEach(lead => {
      const assignedTo = lead.assignedTo || '未割り当て'
      if (!userAnalysis[assignedTo]) {
        userAnalysis[assignedTo] = { leads: 0, value: 0, closed: 0 }
      }
      userAnalysis[assignedTo].leads++
      userAnalysis[assignedTo].value += lead.value || 0
      if (lead.status === 'closed') {
        userAnalysis[assignedTo].closed++
      }
    })

    // 月別売上推移（過去6ヶ月）
    const monthlyRevenue: { month: string; revenue: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)
      
      const monthLeads = leads.filter(lead => {
        if (!lead.createdAt) return false
        try {
          const leadDate = new Date(lead.createdAt)
          return leadDate >= monthStart && leadDate <= monthEnd && lead.status === 'closed'
        } catch (error) {
          return false
        }
      })
      
      const monthRevenue = monthLeads.reduce((sum, lead) => sum + (lead.value || 0), 0)
      monthlyRevenue.push({
        month: month.toLocaleDateString('ja-JP', { month: 'short' }),
        revenue: monthRevenue
      })
    }

    // 平均成約期間の計算
    const closedLeadsWithDates = filteredLeads.filter(lead => 
      lead.status === 'closed' && lead.createdAt && lead.lastContact
    )
    
    let averageClosingTime = 0
    if (closedLeadsWithDates.length > 0) {
      const totalDays = closedLeadsWithDates.reduce((sum, lead) => {
        try {
          const created = new Date(lead.createdAt)
          const closed = new Date(lead.lastContact)
          if (isNaN(created.getTime()) || isNaN(closed.getTime())) return sum
          const days = Math.ceil((closed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24))
          return sum + days
        } catch (error) {
          return sum
        }
      }, 0)
      averageClosingTime = closedLeadsWithDates.length > 0 ? Math.round(totalDays / closedLeadsWithDates.length) : 0
    }

    return NextResponse.json({
      kpis: {
        totalLeads,
        newLeads,
        qualifiedLeads,
        closedLeads,
        lostLeads,
        conversionRate,
        totalValue,
        averageClosingTime
      },
      statusAnalysis,
      sourceAnalysis,
      userAnalysis,
      monthlyRevenue,
      period: {
        start: dateFilter.start.toISOString(),
        end: dateFilter.end.toISOString()
      }
    })

  } catch (error) {
    console.error('[GET /admin/sales/analytics] error:', error)
    return NextResponse.json({ error: '内部エラーが発生しました' }, { status: 500 })
  }
}
