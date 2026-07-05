# AWS コスト予想クイズ

AWS勉強会向けの、リアルタイム参加型クイズアプリです。ホストがAWS構成図を提示し、視聴者は自分のスマホからQRコードで参加してコストを予想・投票します。

- **ホスト画面**: 構成図の表示、投票の開始/締切、投票結果・正解の発表、ランキング表示（プロジェクター投影を想定）
- **視聴者画面**: QRコード/URLから匿名参加、選択式で投票、結果と自分の正誤を確認

## デモフロー

1. ホストが「問題バンク」から出題する問題を選ぶ（構成図を表示）
2. 投票開始 → 視聴者がスマホで選択肢をタップ
3. 投票締切 → まだ結果は見えない（ホスト画面含め誰にも見えない）
4. 「投票結果」ボタンで投票の内訳（棒グラフ）を全員に公開
5. 「正解発表」で正解を公開し、ランキングを更新

## アーキテクチャ

```
ブラウザ (ホスト/視聴者)
  │ HTTPS
  ▼
CloudFront + S3          … 静的サイト配信 (React/Vite SPA)
  │ WebSocket (wss)
  ▼
API Gateway (WebSocket API)
  │
  ▼
Lambda (connect / disconnect / router)
  │
  ▼
DynamoDB (Connections / SessionState / Votes / Scores)
```

- バックエンドはAWS SDKのみで完結（サーバーレス、常時起動コストなし）
- QRコード生成は外部サービス [qrshort](https://github.com/zzzzico12/qrshort) と連携（短縮URL + ロゴ入りQR画像）

## リポジトリ構成

```
shared/    … フロントエンド・バックエンド間で共有する型定義（WSメッセージ、クイズ形式）
backend/   … Lambdaハンドラー（TypeScript）
infra/     … AWS CDK（DynamoDB, API Gateway WebSocket, CloudFront/S3）
frontend/  … React/Vite SPA（ホスト画面・視聴者画面）
```

## セットアップ

```bash
npm install
```

### バックエンドのテスト

```bash
npm test
```

### フロントエンドのローカル開発

```bash
npm run dev --workspace=frontend
```

デプロイ済みのバックエンドに対して動作確認する場合は、`frontend/public/config.json` 相当のWebSocketエンドポイントが必要です（`vite dev` 起動時は `/config.json` をデプロイ先のものに差し替えてください）。

### デプロイ

初回はAWS CDKのブートストラップが必要です。

```bash
cd infra
npx cdk bootstrap aws://<アカウントID>/<リージョン>
```

以降は以下でビルド＋デプロイできます。

```bash
npm run deploy
```

デプロイ後、`SiteUrl`（ホスト/視聴者画面）と `WebSocketUrl` が出力されます。

## クイズ問題の追加・差し替え

`frontend/public/quiz/quiz.json` を編集し、`npm run deploy` するだけで反映されます（バックエンドの変更は不要）。

```json
{
  "id": 4,
  "title": "問題のタイトル",
  "description": "補足説明（任意、構成図の下に表示）",
  "diagramImage": "/quiz/images/q4-your-diagram.png",
  "choices": ["約 $10/月", "約 $50/月", "約 $200/月", "約 $500/月"],
  "correctChoiceIndex": 2,
  "explanation": "正解の根拠（任意、UIには表示されないメモ）"
}
```

構成図はdraw.ioのAWSアイコンで作成し、`frontend/public/quiz/images/` に配置してください。

## セキュリティ

- セッションID（QRコードに含まれる）は公開情報。ホスト操作の認可には別途ブラウザのlocalStorageに保存される秘密の `hostToken` を使用し、セッションごとにサーバー側で検証しています
- 投票の内訳（誰が何を選んだか）は、ホストが「投票結果」ボタンを押すまで、ホスト画面・視聴者画面のどちらにも一切送信されません
- CloudFrontにセキュリティヘッダー（CSP, X-Frame-Options, HSTS等）を設定済み

## コスト

DynamoDBオンデマンド・API Gateway WebSocket従量課金・Lambda（無料枠内）・S3+CloudFrontの構成のため、数十人規模のイベント1回あたり数セント程度、イベント間の待機コストは実質ゼロです。
