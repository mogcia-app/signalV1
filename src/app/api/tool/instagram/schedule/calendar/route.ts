import { NextRequest, NextResponse } from 'next/server'

// カレンダー表示と注意ラベル生成のBFF
export async function POST(request: NextRequest) {
  try {
    const { userId, planData, currentDate } = await request.json()

    if (!userId || !planData) {
      return NextResponse.json(
        { success: false, error: 'userId and planData are required' },
        { status: 400 }
      )
    }

    console.log('📅 BFF カレンダー表示生成開始:', { userId })

    // プラン期間を取得
    const planPeriod = getPlanPeriod(planData)
    const planPeriodDisplay = getPlanPeriodDisplay(planData)
    
    // カレンダーデータを生成
    const calendarData = generateCalendarData(planPeriod, planPeriodDisplay, currentDate)
    
    // 注意ラベル・改善ポイントを生成
    const improvementPoints = generateImprovementPoints(planPeriod, planPeriodDisplay)

    console.log('✅ BFF カレンダー表示生成完了:', {
      planPeriod,
      planPeriodDisplay,
      calendarDays: calendarData.days.length,
      improvementPoints: improvementPoints.length
    })

    return NextResponse.json({
      success: true,
      data: {
        calendar: calendarData,
        improvementPoints,
        planPeriod,
        planPeriodDisplay
      }
    })

  } catch (error) {
    console.error('❌ BFF カレンダー表示生成エラー:', error)
    return NextResponse.json(
      { success: false, error: 'カレンダー表示生成に失敗しました' },
      { status: 500 }
    )
  }
}

// プラン期間を取得
function getPlanPeriod(planData: any): number {
  if (!planData?.planInfo?.planPeriod) return 31
  
  const period = planData.planInfo.planPeriod
  switch (period) {
    case '1ヶ月':
      return 31
    case '3ヶ月':
      return 93
    case '6ヶ月':
      return 186
    case '12ヶ月':
      return 365
    default:
      return 31
  }
}

// プラン期間の表示名を取得
function getPlanPeriodDisplay(planData: any): string {
  if (!planData?.planInfo?.planPeriod) return '1ヶ月'
  return planData.planInfo.planPeriod
}

// カレンダーデータを生成
function generateCalendarData(planPeriod: number, planPeriodDisplay: string, currentDate: string) {
  const date = new Date(currentDate || new Date())
  const currentYear = date.getFullYear()
  const currentMonth = date.getMonth()
  
  // 1ヶ月の場合は従来の月間カレンダー
  if (planPeriod <= 31) {
    return generateMonthlyCalendarData(currentYear, currentMonth)
  }
  
  // 複数月の場合は期間カレンダー
  return generatePeriodCalendarData(planPeriod, planPeriodDisplay, currentYear, currentMonth)
}

// 月間カレンダーデータを生成
function generateMonthlyCalendarData(year: number, month: number) {
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfMonth(year, month)
  const days = []

  // 前月の日付を追加（開始曜日まで）
  for (let i = 0; i < firstDay; i++) {
    const prevMonth = month === 0 ? 11 : month - 1
    const prevYear = month === 0 ? year - 1 : year
    const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth)
    days.push({
      day: daysInPrevMonth - firstDay + i + 1,
      month: 'prev',
      year: prevYear,
      isCurrentMonth: false
    })
  }

  // 今月の日付を追加
  for (let i = 1; i <= daysInMonth; i++) {
    days.push({
      day: i,
      month: 'current',
      year: year,
      isCurrentMonth: true
    })
  }

  // 次月の日付を追加（7の倍数になるまで）
  const remainingDays = 7 - (days.length % 7)
  if (remainingDays < 7) {
    for (let i = 1; i <= remainingDays; i++) {
      const nextMonth = month === 11 ? 0 : month + 1
      const nextYear = month === 11 ? year + 1 : year
      days.push({
        day: i,
        month: 'next',
        year: nextYear,
        isCurrentMonth: false
      })
    }
  }

  return {
    days,
    year,
    month,
    isMonthly: true
  }
}

// 期間カレンダーデータを生成
function generatePeriodCalendarData(planPeriod: number, planPeriodDisplay: string, year: number, month: number) {
  const days = []
  const startDate = new Date(year, month, 1)
  const totalDays = Math.min(planPeriod, 365) // 最大1年まで
  
  // 期間内の日付を生成
  for (let i = 0; i < totalDays; i++) {
    const date = new Date(startDate)
    date.setDate(date.getDate() + i)
    
    days.push({
      day: date.getDate(),
      month: 'current',
      year: date.getFullYear(),
      monthIndex: date.getMonth(),
      isCurrentMonth: true,
      isPlanPeriod: true
    })
  }

  // 7の倍数になるように調整
  const remainingDays = 7 - (days.length % 7)
  if (remainingDays < 7) {
    for (let i = 1; i <= remainingDays; i++) {
      const lastDate = new Date(startDate)
      lastDate.setDate(lastDate.getDate() + totalDays + i - 1)
      days.push({
        day: lastDate.getDate(),
        month: 'next',
        year: lastDate.getFullYear(),
        monthIndex: lastDate.getMonth(),
        isCurrentMonth: false,
        isPlanPeriod: false
      })
    }
  }

  return {
    days,
    year,
    month,
    isMonthly: false,
    planPeriod,
    planPeriodDisplay
  }
}

// 月の日数を取得
function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

// 月の開始曜日を取得
function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay()
}

// 改善ポイント・注意ラベルを生成
function generateImprovementPoints(planPeriod: number, planPeriodDisplay: string) {
  const isMonthly = planPeriod <= 31
  
  return {
    title: isMonthly ? '改善ポイント・注意ラベル' : `${planPeriodDisplay}期間の改善ポイント`,
    weeklyCheckpoints: {
      title: '毎週チェック項目',
      items: [
        {
          icon: '🔄',
          text: '毎週木曜: 投稿振り返り・改善ポイント特定'
        },
        {
          icon: '📊',
          text: '毎週日曜: パフォーマンス分析・投稿タイミング調整'
        }
      ]
    },
    biweeklyCheckpoints: {
      title: '隔週チェック項目',
      items: [
        {
          icon: '💡',
          text: '2週に1回: コンテンツ最適化・ハッシュタグ戦略見直し'
        },
        {
          icon: '🎯',
          text: '2週に1回: ターゲット層分析・競合分析'
        }
      ]
    },
    periodCheckpoints: {
      title: isMonthly ? '月間チェック項目' : `${planPeriodDisplay}期間チェック項目`,
      items: [
        {
          icon: '📋',
          text: `${isMonthly ? '月初' : '期間開始'}: 計画見直し・戦略調整`
        },
        {
          icon: '🔍',
          text: `${isMonthly ? '月中' : '期間中間'}: 中間振り返り・軌道修正`
        },
        {
          icon: '📊',
          text: `${isMonthly ? '月末' : '期間終了'}: 期間振り返り・次期計画策定`
        }
      ]
    },
    attentionLabels: {
      title: '重要な注意点',
      items: [
        '2周目で伸び悩んだら計画を見直しましょう',
        '毎週木曜は投稿振り返りの日です',
        `${isMonthly ? '月末' : '期間終了時'}は戦略の見直しタイミングです`,
        'パフォーマンスが悪い週は翌週の戦略を調整しましょう',
        ...(planPeriod > 31 ? [`${planPeriodDisplay}期間中は定期的な進捗確認が重要です`] : [])
      ]
    }
  }
}
