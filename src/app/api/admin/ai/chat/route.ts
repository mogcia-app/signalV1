import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// AIチャット機能
export async function POST(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      const body = await request.json()
      const { message, context, roomId } = body

      if (!message || !message.trim()) {
        throw new Error('メッセージが指定されていません')
      }

      // システム全体の情報を取得
      const systemInfo = await getSystemInfo()

      // ガイド情報を取得
      const guidesInfo = await getGuidesInfo()

      // AIプロンプトを構築
      const prompt = buildAIPrompt(message, systemInfo, guidesInfo, context)

      // AIサービスを呼び出し（実際のAIサービスに置き換える）
      const aiResponse = await callAIService(prompt)

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_ai_chat_used',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          message: message.substring(0, 100), // 最初の100文字のみ記録
          context: context || 'general',
          roomId: roomId || null,
          responseLength: aiResponse.length,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'ai_chat',
        resourceId: roomId || 'general',
        severity: 'low',
        source: 'admin'
      })

      return {
        success: true,
        response: aiResponse
      }
    } catch (error) {
      console.error('Error in AI chat:', error)
      throw new Error('AI機能でエラーが発生しました')
    }
  })
}

// システム情報を取得
async function getSystemInfo() {
  try {
    // ユーザー数
    const usersSnapshot = await adminDb.collection('users').get()
    const userCount = usersSnapshot.size

    // チーム数
    const teamsSnapshot = await adminDb.collection('teams').get()
    const teamCount = teamsSnapshot.size

    // 最近のアクティビティ
    const recentLogsSnapshot = await adminDb
      .collection('audit_logs')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get()

    const recentActivities = recentLogsSnapshot.docs.map(doc => {
      const data = doc.data()
      return {
        action: data.action,
        timestamp: data.timestamp?.toDate()?.toISOString(),
        performedBy: data.performedBy
      }
    })

    return {
      userCount,
      teamCount,
      recentActivities,
      timestamp: new Date().toISOString()
    }
  } catch (error) {
    console.error('Error getting system info:', error)
    return {
      userCount: 0,
      teamCount: 0,
      recentActivities: [],
      timestamp: new Date().toISOString()
    }
  }
}

// ガイド情報を取得
async function getGuidesInfo() {
  try {
    const guidesSnapshot = await adminDb.collection('guides').get()
    const guides = guidesSnapshot.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        title: data.title || '無題',
        content: data.content || '',
        category: data.category || 'その他',
        tags: data.tags || [],
        createdAt: data.createdAt?.toDate()?.toISOString(),
        updatedAt: data.updatedAt?.toDate()?.toISOString(),
        isPublished: data.isPublished || false
      }
    })

    return {
      totalGuides: guides.length,
      publishedGuides: guides.filter(g => g.isPublished).length,
      guides: guides.slice(0, 20) // 最新20件のガイドのみ
    }
  } catch (error) {
    console.error('Error getting guides info:', error)
    return {
      totalGuides: 0,
      publishedGuides: 0,
      guides: []
    }
  }
}

// AIプロンプトを構築
function buildAIPrompt(userMessage: string, systemInfo: any, guidesInfo: any, context: string) {
  const basePrompt = `あなたは「Signal Admin」システムの使い方を教えるAIアシスタントです。管理者がシステムの操作方法で困った時に、分かりやすく具体的に教えてください。

## 現在のシステム状況
- 登録ユーザー数: ${systemInfo.userCount}人
- チーム数: ${systemInfo.teamCount}個
- ガイド数: ${guidesInfo.totalGuides}件（公開中: ${guidesInfo.publishedGuides}件）

## 基本的な使い方

### 1. ダッシュボード (/admin/dashboard)
**何ができる？**
- システム全体の状況を一目で確認
- ユーザー数、チーム数、最近の活動を表示
- 重要な通知やアラートを確認

**使い方:**
- 左のメニューから「ダッシュボード」をクリック
- 各統計データを確認
- グラフやチャートで傾向を把握

### 2. 管理者管理 (/admin/add-admin)
**何ができる？**
- 新しい管理者を追加
- 管理者の権限を設定
- 管理者アカウントを管理

**使い方:**
- 「管理者管理」をクリック
- 「新規管理者追加」ボタンをクリック
- メールアドレス、名前、権限を入力
- 「追加」ボタンをクリック

### 3. 利用者管理 (/admin/teams)
**何ができる？**
- ユーザー一覧を確認
- ユーザーを追加・編集・削除
- チームを作成・管理
- ユーザーをチームに所属させる

**使い方:**
- 「利用者管理」をクリック
- ユーザー一覧で各ユーザーの情報を確認
- 「新規ユーザー追加」でユーザーを追加
- 「チーム作成」でチームを作成
- ユーザーをドラッグ&ドロップでチームに所属

### 4. ガイド管理 (/admin/guides)
**何ができる？**
- 使い方ガイドを作成・編集
- 画像や動画を追加
- ガイドを公開・非公開に設定

**使い方:**
- 「ガイド管理」をクリック
- 「新規ガイド作成」をクリック
- タイトル、内容、画像を入力
- 「公開」ボタンで公開設定

### 5. 営業管理 (/admin/sales)
**何ができる？**
- 営業データを管理
- 売上レポートを確認
- 営業活動を記録

**使い方:**
- 「営業管理」をクリック
- 各タブで営業データを確認
- 「新規追加」でデータを入力

### 6. PDCA管理 (/admin/pdca)
**何ができる？**
- 計画・実行・評価・改善のサイクルを管理
- チェック項目を作成
- 進捗を追跡

**使い方:**
- 「PDCA管理」をクリック
- 各サイクルのタブを選択
- 「新規作成」で項目を追加

### 7. スケジュール管理 (/admin/schedule)
**何ができる？**
- イベントや会議を管理
- カレンダーでスケジュールを確認
- 参加者を招待

**使い方:**
- 「スケジュール管理」をクリック
- カレンダー上で日付をクリック
- イベント情報を入力

### 8. AI管理 (/admin/ai)
**何ができる？**
- AIの設定を管理
- ユーザー別のAI設定
- AIの使用状況を確認

**使い方:**
- 「AI管理」をクリック
- 各設定項目を確認・変更
- 「保存」ボタンで設定を保存

### 9. 社内チャット (/admin/chat)
**何ができる？**
- 管理者同士でチャット
- AIに質問
- グループチャットを作成

**使い方:**
- 「社内チャット」をクリック
- 「+ 新規作成」でチャットルームを作成
- メッセージを入力して送信
- 紫のAIボタンでAIに質問

### 10. AIチャット (/admin/ai-chat)
**何ができる？**
- AIに直接質問
- システムの使い方を聞く
- 問題解決のアドバイスを受ける

**使い方:**
- 「AIチャット」をクリック
- 質問を入力
- 送信ボタンをクリック
- テンプレートから質問を選択することも可能

### 11. 監査ログ (/admin/audit-logs)
**何ができる？**
- システムの操作履歴を確認
- エラーや問題を調査
- セキュリティを監視

**使い方:**
- 「監査ログ」をクリック
- フィルターで期間や操作を絞り込み
- 各ログの詳細を確認

### 12. システム管理 (/admin/system)
**何ができる？**
- システムの設定を変更
- セキュリティ設定
- バックアップ設定

**使い方:**
- 「システム管理」をクリック
- 各設定項目を確認・変更
- 「保存」で設定を適用

## よくある質問

### Q: ユーザーがログインできない
**A: 以下の手順で確認してください**
1. 利用者管理でユーザーの状態を確認
2. 権限設定が正しいかチェック
3. 必要に応じてパスワードリセット

### Q: チームにユーザーを追加できない
**A: 以下の手順で確認してください**
1. 利用者管理でユーザーが存在するか確認
2. チームの設定を確認
3. 権限設定をチェック

### Q: ガイドが表示されない
**A: 以下の手順で確認してください**
1. ガイド管理で公開設定を確認
2. ユーザーの権限をチェック
3. ブラウザのキャッシュをクリア

### Q: エラーが発生する
**A: 以下の手順で確認してください**
1. 監査ログでエラーの詳細を確認
2. ブラウザを再読み込み
3. 必要に応じてシステム管理者に連絡

## 回答のコツ
1. **具体的な手順**: 「ここをクリックして、次にここを選択して...」のように具体的に
2. **画面の場所**: 「左のメニューから」「右上のボタンで」のように場所を明確に
3. **エラー対応**: 問題が起きた時の対処法も一緒に教える
4. **関連機能**: 関連する他の機能も案内する

質問: ${userMessage}

上記の情報を参考に、管理者が実際に操作できるよう、具体的で分かりやすい手順を教えてください。画面の場所やボタンの名前も具体的に説明してください。`

  return basePrompt
}

// AIサービスを呼び出し（実際のAIサービスに置き換える）
async function callAIService(prompt: string): Promise<string> {
  // 実際のAIサービス（OpenAI、Claude等）に置き換える
  // 現在はモックレスポンスを返す
  
  // 簡単なキーワードベースの応答
  if (prompt.includes('ユーザー') || prompt.includes('利用者')) {
    return `現在のシステムには${prompt.includes('登録') ? '登録' : ''}ユーザーがいます。

ユーザー管理について:
- ユーザーの追加・編集・削除が可能です
- ユーザーの権限設定（管理者・一般ユーザー）ができます
- ユーザーのAIプロファイル設定が可能です
- チームへの所属設定ができます

詳細な操作は「利用者管理」ページで行えます。`
  }

  if (prompt.includes('チーム')) {
    return `チーム管理機能について:

- チームの作成・編集・削除が可能です
- チームメンバーの追加・削除ができます
- チームの権限設定が可能です
- チーム招待機能があります

詳細な操作は「チーム管理」ページで行えます。`
  }

  if (prompt.includes('ガイド')) {
    return `ガイド管理機能について:

- ガイドの作成・編集・削除が可能です
- 画像のアップロードができます
- リッチテキストエディタで詳細な内容を作成できます
- ガイドの公開・非公開設定が可能です

詳細な操作は「ガイド管理」ページで行えます。`
  }

  if (prompt.includes('エラー') || prompt.includes('問題')) {
    return `システムの問題解決について:

1. 監査ログを確認してください
2. エラーメッセージの詳細を確認してください
3. ユーザーの権限設定を確認してください
4. 必要に応じてシステム管理者に連絡してください

具体的なエラー内容を教えていただければ、より詳細な解決方法をお伝えできます。`
  }

  // デフォルトの応答
  return `こんにちは！管理者向けAIアシスタントです。

システムについて何かお困りのことがあれば、お気軽にお聞きください。

以下のような質問にお答えできます:
- ユーザー管理について
- チーム管理について
- ガイド管理について
- システムの操作方法
- エラーの解決方法
- 設定の変更方法

具体的な質問をしていただければ、より詳細にお答えします。`
}
