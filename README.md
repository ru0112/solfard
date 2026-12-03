# Solfard

楽譜と音源をひとつのURLで共有する、Next.js / Supabase アプリです。ログインなしでルームを作成できます。

## ローカル開発

1. Supabase プロジェクトを作成します。
2. Supabase SQL Editor で [`supabase/migrations/20261203210000_initial_schema.sql`](./supabase/migrations/20261203210000_initial_schema.sql) を実行します。`rooms`、`sheet_musics`、`audio_files` と `sheets` / `audios` Storage bucket および匿名アクセス用ポリシーが作成されます。
3. プロジェクトの API 設定から Project URL と anon / publishable key を取得し、`.env.example` を `.env.local` にコピーして値を設定します。

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

4. 依存関係をインストールして開発サーバーを起動します。

   ```bash
   npm install
   npm run dev
   ```

`NEXT_PUBLIC_` 環境変数はブラウザーに公開されます。anon / publishable key のみを設定し、service-role key は絶対に設定しないでください。

## Vercel デプロイ

Git リポジトリを Vercel にインポートすると、Next.js のビルド設定が自動検出され、デフォルトブランチへの push ごとにデプロイされます。Vercel の Project Settings → Environment Variables に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定し、Production / Preview / Development の対象環境を選んでから再デプロイしてください。Supabase migration は先に対象の Supabase プロジェクトで実行します。

このリポジトリには [`vercel.json`](./vercel.json) を含めています。実際の Supabase / Vercel プロジェクトの作成・接続は各サービスのアカウントで行ってください。

## ルームとファイル

- トップ画面の「バンドを作成」で UUID ルームを作成します。URL は `/rooms/[roomId]` です。
- ルームごとに楽譜 1 件（PDF / PNG / JPEG / WebP / GIF、50MB 以下）と音源 1 件（MP3 / WAV、100MB 以下）を保存します。同じ種類のファイルを再アップロードすると置き換わります。
- 楽譜のプレビューと音源プレイヤーは同じ画面に表示され、ファイル情報は Supabase から読み直されます。PDF は PDF.js でページごとに描画するため、モバイル Safari でも全ページを縦にスクロールできます。
- この認証なし構成では匿名ユーザーがルームとファイルを読み書きできます。URL はアクセス制御ではなく、共有先を信頼できるメンバーに限定してください。本番で非公開性や書き込み制限が必要なら、認証やサーバー側の認可を追加してください。

## 検証

```bash
npx tsc --noEmit
npm run build
```
