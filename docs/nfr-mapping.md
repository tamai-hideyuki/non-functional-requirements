# NFR マッピング: 実装と非機能要件の対応表

各ファイル・設計判断がどの非機能要件カテゴリに対応しているかを示す。

## 1. パフォーマンス（Performance）

| 実装 | 内容 |
|---|---|
| `src/db/client.ts` | WAL モード、`synchronous = NORMAL` で読み取り性能向上 |
| `src/db/schema.ts` | `code` カラムにユニークインデックスで O(1) ルックアップ |
| `src/routes/redirect.ts` | `Cache-Control: private, max-age=300` でブラウザキャッシュ活用 |
| `src/lib/nanoid.ts` | 高速な短縮コード生成 |
| `src/lib/metrics.ts` | ヒストグラムでレスポンスタイム分布を計測 |
| `src/middleware/rate-limit.ts` | `setInterval().unref()` でメモリリーク防止 |

## 2. スケーラビリティ（Scalability）

| 実装 | 内容 |
|---|---|
| `src/config.ts` | 環境変数による設定外出し（12-Factor App） |
| `src/middleware/rate-limit.ts` | コメントで Redis 移行パスを記載 |
| `Dockerfile` | コンテナ化によるオーケストレーション対応 |
| 設計全体 | ステートレスなHTTPハンドラ設計 |

## 3. 可用性（Availability）

| 実装 | 内容 |
|---|---|
| `src/routes/health.ts` | `/health`（liveness）と `/health/ready`（readiness）プローブ |
| `src/index.ts` | SIGTERM/SIGINT のグレースフルシャットダウン |
| `src/middleware/rate-limit.ts` | 過負荷からのサービス保護 |
| `Dockerfile` | `HEALTHCHECK` 命令 |
| `docker-compose.yml` | `restart: unless-stopped` |

## 4. 信頼性・耐障害性（Reliability / Fault Tolerance）

| 実装 | 内容 |
|---|---|
| `src/services/url-service.ts` | nanoid 衝突時のリトライ（最大3回） |
| `src/services/url-service.ts` | 同一URL の冪等性（既存レコードを返す） |
| `src/services/url-service.ts` | `UPDATE...RETURNING` によるアトミックなクリックカウント |
| `src/config.ts` | 起動時バリデーションによるフェイルファスト |
| `src/middleware/error-handler.ts` | 全未処理エラーのキャッチ |

## 5. セキュリティ（Security）

| 実装 | 内容 |
|---|---|
| `src/lib/validation.ts` | Zod による入力バリデーション |
| `src/lib/validation.ts` | プライベートIP ブロック（SSRF 防止） |
| `src/middleware/security-headers.ts` | X-Content-Type-Options, X-Frame-Options, HSTS, CSP 等 |
| `src/middleware/rate-limit.ts` | IP ベースのレートリミット |
| `src/middleware/error-handler.ts` | 本番でスタックトレースを非公開 |
| `src/lib/logger.ts` | Authorization/Cookie ヘッダーの秘匿 |
| `Dockerfile` | 非 root ユーザーで実行 |
| `src/db/client.ts` | パラメータバインドによる SQL インジェクション防止 |

## 6. 可観測性（Observability）

| 実装 | 内容 |
|---|---|
| `src/lib/logger.ts` | Pino による構造化 JSON ログ |
| `src/middleware/request-id.ts` | リクエスト ID の生成・伝播（分散トレーシング） |
| `src/middleware/request-logger.ts` | リクエスト/レスポンスのログ（メソッド、パス、ステータス、所要時間） |
| `src/lib/metrics.ts` | カウンター・ヒストグラムの自前実装 |
| `src/routes/metrics.ts` | Prometheus 互換メトリクスエンドポイント |

## 7. 保守性（Maintainability）

| 実装 | 内容 |
|---|---|
| `tsconfig.json` | `strict: true` による厳格な型チェック |
| `src/app.ts` | App Factory パターン（テスト容易性） |
| プロジェクト構造 | routes / services / middleware / lib の明確な責務分離 |
| `tests/` | 統合テスト 13 件 |
| `src/types/index.ts` | 共有型定義 |

## 8. デプロイ容易性（Deployability）

| 実装 | 内容 |
|---|---|
| `Dockerfile` | マルチステージビルドでイメージサイズ最小化 |
| `docker-compose.yml` | ローカル環境の再現性 |
| `src/config.ts` | 環境変数による設定管理 |
| `package.json` | dev / build / start / test / typecheck スクリプト |
| `tsup.config.ts` | プロダクションビルド設定 |

## 9. 互換性・移植性（Compatibility / Portability）

| 実装 | 内容 |
|---|---|
| ルート設計 | `/api/` プレフィックスで API バージョニング準備 |
| `package.json` | `engines: { node: ">=22.0.0" }` で対応バージョン明示 |
| `tsconfig.json` | `target: ES2022`, `module: NodeNext` |

## 10. コンプライアンス・規制要件

| 実装 | 内容 |
|---|---|
| `src/db/schema.ts` | `audit_log` テーブルで操作履歴を記録 |
| `src/services/url-service.ts` | `writeAuditLog()` で URL 短縮操作を監査 |
| `src/routes/shorten.ts` | IP アドレスの記録 |
| `src/services/url-service.ts` | URL 有効期限（`expires_at`）によるデータライフサイクル管理 |
