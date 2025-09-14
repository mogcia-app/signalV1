# Admin API 仕様書

## 概要

このドキュメントは、AdminシステムのAPIエンドポイントの仕様を定義します。

## 基本情報

- **Base URL**: `/api/admin`
- **認証方式**: Bearer Token (Firebase ID Token)
- **レスポンス形式**: JSON
- **文字エンコーディング**: UTF-8

## 認証

すべてのAPIエンドポイントは管理者権限が必要です。

### 認証ヘッダー

```http
Authorization: Bearer <firebase-id-token>
```

### 認証エラー

| ステータスコード | エラーコード | 説明 |
|----------------|-------------|------|
| 401 | `unauthorized` | 認証トークンが無効または期限切れ |
| 403 | `forbidden` | 管理者権限が不足 |

## 共通レスポンス形式

### 成功レスポンス

```json
{
  "success": true,
  "data": <レスポンスデータ>,
  "message": "操作が成功しました",
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  },
  "metadata": {
    "timestamp": "2024-01-01T00:00:00.000Z",
    "version": "1.0.0",
    "requestId": "req-123456"
  }
}
```

### エラーレスポンス

```json
{
  "success": false,
  "error": "error_code",
  "message": "エラーメッセージ",
  "details": <エラー詳細>,
  "code": "SPECIFIC_ERROR_CODE",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## エンドポイント一覧

### 認証関連

#### POST /api/admin/check-admin

管理者権限を確認します。

**リクエスト**
```json
{
  "idToken": "firebase-id-token"
}
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "isAdmin": true,
    "uid": "user-uid",
    "email": "admin@example.com"
  },
  "message": "管理者認証が成功しました"
}
```

### ユーザー管理

#### GET /api/admin/users

利用者一覧を取得します。

**クエリパラメータ**
- `page` (number): ページ番号 (デフォルト: 1)
- `limit` (number): 1ページあたりの件数 (デフォルト: 20)
- `status` (string): ステータスフィルター (`all`, `active`, `inactive`, `suspended`)
- `plan` (string): プランフィルター (`all`, `trial`, `annual`)
- `usage` (string): 利用形態フィルター (`all`, `solo`, `team`)
- `search` (string): 検索キーワード

**レスポンス**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "uid": "user-uid",
        "email": "user@example.com",
        "displayName": "ユーザー名",
        "plan": "trial",
        "usage": "solo",
        "sns": ["instagram", "x"],
        "status": "active",
        "addedAt": "2024-01-01T00:00:00.000Z",
        "lastLoginAt": "2024-01-01T00:00:00.000Z",
        "teamInfo": {
          "teamName": "チーム名",
          "teamSize": 5
        },
        "aiProfiles": {
          "instagram": {
            "businessType": "ECサイト",
            "targetAudience": "20-30代女性",
            "contentStrategy": "商品紹介",
            "painPoints": "集客",
            "teamStructure": "マーケター1名",
            "goals": "フォロワー増加"
          }
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

#### POST /api/admin/users

新しい利用者を登録します。

**リクエスト**
```json
{
  "idToken": "firebase-id-token",
  "userData": {
    "email": "user@example.com",
    "displayName": "ユーザー名",
    "plan": "trial",
    "usage": "solo",
    "sns": ["instagram", "x"],
    "teamInfo": {
      "teamName": "チーム名",
      "teamSize": 5
    },
    "aiProfiles": {
      "instagram": {
        "businessType": "ECサイト",
        "targetAudience": "20-30代女性",
        "contentStrategy": "商品紹介",
        "painPoints": "集客",
        "teamStructure": "マーケター1名",
        "goals": "フォロワー増加"
      }
    }
  }
}
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "uid": "new-user-uid",
    "email": "user@example.com",
    "displayName": "ユーザー名",
    "loginInfo": {
      "email": "user@example.com",
      "temporaryPassword": "temp-password",
      "loginUrl": "/tool/login"
    }
  },
  "message": "利用者登録が完了しました"
}
```

#### PUT /api/admin/users/[userId]

利用者情報を更新します。

**リクエスト**
```json
{
  "idToken": "firebase-id-token",
  "updates": {
    "displayName": "更新されたユーザー名",
    "plan": "annual",
    "status": "active"
  }
}
```

**レスポンス**
```json
{
  "success": true,
  "message": "利用者情報が更新されました"
}
```

### 管理者管理

#### GET /api/admin/admins

管理者一覧を取得します。

**レスポンス**
```json
{
  "success": true,
  "data": {
    "admins": [
      {
        "uid": "admin-uid",
        "email": "admin@example.com",
        "displayName": "管理者名",
        "role": "admin",
        "status": "active",
        "addedAt": "2024-01-01T00:00:00.000Z",
        "lastLoginAt": "2024-01-01T00:00:00.000Z",
        "addedBy": "super-admin-uid"
      }
    ],
    "total": 5
  }
}
```

#### POST /api/admin/add-admin

新しい管理者を追加します。

**リクエスト**
```json
{
  "idToken": "firebase-id-token",
  "newAdminData": {
    "email": "admin@example.com",
    "displayName": "管理者名",
    "temporaryPassword": "temp-password"
  }
}
```

**レスポンス**
```json
{
  "success": true,
  "data": {
    "uid": "new-admin-uid",
    "email": "admin@example.com",
    "displayName": "管理者名"
  },
  "message": "管理者アカウントが正常に作成されました"
}
```

### ダッシュボード

#### GET /api/admin/dashboard/stats

ダッシュボード統計情報を取得します。

**レスポンス**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalUsers": 1000,
      "totalTeams": 50,
      "newUsersThisMonth": 100,
      "newTeamsThisMonth": 10,
      "activeUsers": 800,
      "toolActivity": 5000,
      "adminActivity": 200
    },
    "recentActivity": [
      {
        "action": "user_registered",
        "timestamp": "2024-01-01T00:00:00.000Z",
        "source": "admin_panel"
      }
    ]
  }
}
```

#### GET /api/admin/dashboard/realtime

リアルタイム統計情報を取得します。

**レスポンス**
```json
{
  "success": true,
  "data": {
    "activeUsers": {
      "current": 150,
      "trend": "up",
      "change": 5
    },
    "systemLoad": {
      "cpu": 45,
      "memory": 60,
      "disk": 30,
      "status": "normal"
    },
    "errorRate": {
      "current": "0.5",
      "trend": "down",
      "change": "0.1"
    },
    "responseTime": {
      "average": 120,
      "p95": 200,
      "status": "fast"
    },
    "lastUpdated": "2024-01-01T00:00:00.000Z"
  }
}
```

### AI設定

#### PUT /api/admin/update-user-ai

利用者のAI設定を更新します。

**リクエスト**
```json
{
  "idToken": "firebase-id-token",
  "userId": "user-uid",
  "aiProfiles": {
    "instagram": {
      "businessType": "ECサイト",
      "targetAudience": "20-30代女性",
      "contentStrategy": "商品紹介",
      "painPoints": "集客",
      "teamStructure": "マーケター1名",
      "goals": "フォロワー増加"
    }
  }
}
```

**レスポンス**
```json
{
  "success": true,
  "message": "AI設定が正常に更新されました"
}
```

## エラーコード一覧

| エラーコード | ステータスコード | 説明 |
|-------------|----------------|------|
| `unauthorized` | 401 | 認証が必要です |
| `forbidden` | 403 | アクセス権限がありません |
| `not_found` | 404 | リソースが見つかりません |
| `bad_request` | 400 | リクエストが無効です |
| `validation_error` | 400 | 入力データが無効です |
| `internal_error` | 500 | サーバーエラーが発生しました |
| `too_many_requests` | 429 | リクエストが多すぎます |
| `service_unavailable` | 503 | サービスが利用できません |

## レート制限

- **認証API**: 1分間に10回
- **データ取得API**: 1分間に60回
- **データ更新API**: 1分間に30回

## バージョニング

現在のAPIバージョン: **v1.0.0**

バージョンはレスポンスの`metadata.version`フィールドで確認できます。

## 更新履歴

| バージョン | 日付 | 変更内容 |
|-----------|------|----------|
| 1.0.0 | 2024-01-01 | 初回リリース |
