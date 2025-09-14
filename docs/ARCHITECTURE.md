# Signal V2 アーキテクチャドキュメント

## 概要

Signal V2は、Next.js 14（App Router）とFirebaseを使用したモダンなWebアプリケーションです。管理者機能とツール機能を統合し、セキュリティとパフォーマンスを重視した設計となっています。

## アーキテクチャ概要

```
signal-v2/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── admin/             # 管理者機能
│   │   ├── tool/              # ツール機能
│   │   └── api/               # API エンドポイント
│   ├── components/             # 共通UIコンポーネント
│   ├── contexts/               # React Context
│   ├── lib/                    # ライブラリ設定
│   └── _utils/                 # ユーティリティ関数
├── packages/                    # 共通パッケージ
│   ├── auth/                   # 認証・認可
│   ├── firestore/              # Firestore関連
│   └── schemas/                # データスキーマ
├── functions/                   # Firebase Cloud Functions
└── docs/                       # ドキュメント
```

## 技術スタック

### フロントエンド
- **Next.js 14**: App Router、Server Components
- **TypeScript**: 型安全性の確保
- **Tailwind CSS**: スタイリング
- **React**: UIライブラリ

### バックエンド
- **Firebase**: 認証、データベース、ストレージ
- **Firebase Admin SDK**: サーバーサイド認証
- **Cloud Functions**: サーバーレス関数

### データベース
- **Firestore**: NoSQLデータベース
- **Firestore Security Rules**: セキュリティ制御

### 開発・運用
- **ESLint**: コード品質管理
- **TypeScript**: 型チェック
- **Firebase Emulator**: ローカル開発環境

## セキュリティアーキテクチャ

### 認証・認可

#### 管理者認証
```typescript
// src/lib/auth/requireAdmin.ts
export async function requireAdmin(req: Request): Promise<AdminUser>
```

- Firebase ID Tokenによる認証
- カスタムクレームによる権限管理
- チームベースのアクセス制御

#### 権限管理
```typescript
// packages/auth/permissions.ts
export class PermissionChecker {
  hasPermission(user: AdminUser, permission: Permission): boolean
  hasRole(user: AdminUser, role: string): boolean
  isAdmin(user: AdminUser): boolean
}
```

### データセキュリティ

#### Firestore Security Rules
```javascript
// firestore.rules
match /users/{userId} {
  allow read, write: if request.auth != null && 
    (request.auth.uid == userId || 
     request.auth.token.admin == true)
}
```

- ユーザーベースのアクセス制御
- チームベースのデータ分離
- 管理者権限の詳細制御

#### セキュリティヘッダー
```typescript
// src/middleware.ts
response.headers.set('X-Frame-Options', 'DENY')
response.headers.set('Content-Security-Policy', '...')
```

## API アーキテクチャ

### 共通ハンドラー

#### 管理者API共通処理
```typescript
// src/app/api/admin/_kit/handle.ts
export async function handleAdmin<T>(
  req: NextRequest,
  schema: z.ZodSchema<T>,
  logic: (ctx: AdminContext) => Promise<any>
)
```

- 認証・認可の統一処理
- レート制限の適用
- 入力バリデーション（Zod）
- エラーハンドリングの統一

#### リソース操作ヘルパー
```typescript
export async function handleAdminCreate<T>(...)
export async function handleAdminUpdate<T>(...)
export async function handleAdminDelete<T>(...)
```

- 監査ログの自動記録
- 一貫したレスポンス形式

### エラーハンドリング

#### エラータイプ
```typescript
// packages/errors/index.ts
export class ValidationError extends Error implements AppError
export class AuthenticationError extends Error implements AppError
export class AuthorizationError extends Error implements AppError
export class NotFoundError extends Error implements AppError
```

#### エラーレスポンス
```typescript
export function createErrorResponse(error: AppError | Error)
export function logError(error: AppError | Error, context?: string)
```

## データモデル

### ユーザー管理
```typescript
interface AdminUser {
  uid: string
  email: string
  admin: boolean
  roles: string[]
  teamId?: string
  permissions: Permission[]
}
```

### PDCAサイクル
```typescript
interface PDCACycle {
  id: string
  name: string
  status: 'planning' | 'executing' | 'checking' | 'acting'
  teamId: string
  salesPersonId: string
  createdAt: Date
  updatedAt: Date
}
```

### 営業リード
```typescript
interface SalesLead {
  id: string
  company: string
  email: string
  status: LeadStatus
  assignedTo?: string
  teamId: string
  value?: number
  notes?: string
}
```

## 監査ログ

### 監査ログ構造
```typescript
interface AuditLogEntry {
  action: string
  details: Record<string, any>
  timestamp: Date
  performedBy: string
  ipAddress?: string
  userAgent?: string
  resourceType?: string
  resourceId?: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}
```

### 自動監査ログ記録
- リソース作成・更新・削除の自動記録
- 権限変更の詳細記録
- IPアドレス・ユーザーエージェントの記録

## パフォーマンス最適化

### Firestoreインデックス
```json
// firestore.indexes.json
{
  "collectionGroup": "pdca_cycles",
  "fields": [
    { "fieldPath": "teamId", "order": "ASCENDING" },
    { "fieldPath": "status", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

### キャッシュ戦略
- 静的アセットの最適化
- APIレスポンスの効率化
- データベースクエリの最適化

## 開発・運用

### ローカル開発環境
```bash
# Firebase Emulatorの起動
firebase emulators:start

# 開発サーバーの起動
npm run dev
```

### テスト
```bash
# TypeScript型チェック
npx tsc --noEmit

# テストの実行
npm run test
```

### デプロイ
```bash
# Firebaseへのデプロイ
firebase deploy

# Vercelへのデプロイ
vercel --prod
```

## 今後の拡張予定

### Phase 6: 高度な機能
- リアルタイム通知システム
- 高度なレポート機能
- データエクスポート機能

### Phase 7: パフォーマンス向上
- データベースクエリの最適化
- キャッシュ戦略の改善
- CDNの導入

### Phase 8: 運用・監視
- ログ集約システム
- メトリクス収集
- アラート設定

## トラブルシューティング

### よくある問題

#### TypeScriptエラー
```bash
# 型チェックの実行
npx tsc --noEmit --skipLibCheck
```

#### Firebase接続エラー
- 環境変数の確認
- Firebase Emulatorの起動確認
- ネットワーク接続の確認

#### 認証エラー
- ID Tokenの有効性確認
- カスタムクレームの確認
- Firestore Rulesの確認

## コントリビューション

### 開発ガイドライン
1. TypeScriptの使用
2. ESLintルールの遵守
3. 共通ハンドラーの使用
4. 適切なエラーハンドリング
5. 監査ログの記録

### コードレビュー
- セキュリティの確認
- パフォーマンスの確認
- テストカバレッジの確認
- ドキュメントの更新

## ライセンス

このプロジェクトは社内使用を目的としています。

