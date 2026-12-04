# Portfolio - Ryo Ohshima

FEエンジニア 大島 龍 のポートフォリオサイトです。

🔗 **https://ryoohshima.com**

## Tech Stack

- **Framework**: [Astro](https://astro.build/) v5
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) v4
- **Language**: TypeScript
- **Icons**: [astro-icon](https://www.astroicon.dev/) (Simple Icons)
- **Hosting**: Cloudflare Workers (Static Assets)

## Features

- **View Transitions API** - ページ間のスムーズなアニメーション遷移
- **タイピングアニメーション** - Heroセクションの職種表示
- **パーティクル背景** - CSS アニメーションによる動的な背景
- **レスポンシブデザイン** - モバイル・タブレット・デスクトップ対応
- **SSG** - 静的サイト生成による高速なページ読み込み

## Project Structure

```
/
├── src/
│   ├── assets/
│   │   └── images/
│   │       └── projects/        # プロジェクト画像
│   ├── components/
│   │   ├── Header.astro
│   │   ├── Hero.astro
│   │   ├── Projects.astro
│   │   ├── Skills.astro
│   │   └── Contact.astro
│   ├── data/
│   │   ├── about.ts             # プロフィール・経歴データ
│   │   └── projects.ts          # プロジェクトデータ
│   ├── layouts/
│   │   └── Layout.astro
│   └── pages/
│       ├── index.astro
│       ├── about.astro
│       └── projects/
│           └── [slug].astro     # プロジェクト詳細ページ
├── astro.config.mjs
├── tailwind.config.ts
└── package.json
```

## Development

```bash
# 依存関係のインストール
pnpm install

# 開発サーバーの起動 (localhost:4321)
pnpm dev

# 本番ビルド
pnpm build

# ビルド結果のプレビュー
pnpm preview
```

## microCMS での実績入稿

microCMS にリスト形式の API を作成し、エンドポイントを `projects` に設定します。
以下のフィールド ID でスキーマを作成してください。

| フィールド ID | 種類 | 必須 | 内容 |
| --- | --- | --- | --- |
| `title` | テキストフィールド | はい | 実績名 |
| `description` | テキストフィールド | はい | 一覧用の説明 |
| `url` | テキストフィールド | いいえ | 公開サイトの HTTP / HTTPS URL |
| `github` | テキストフィールド | いいえ | GitHub の HTTP / HTTPS URL |
| `skills` | セレクトフィールド（複数選択） | いいえ | 使用スキル。下記の項目を選択肢に登録 |
| `image` | 画像 | いいえ | 実績画像 |

`skills` の選択肢には、サイトの SKILLS と既存実績の使用技術を登録します。

TypeScript / React / Next.js / Astro / Node.js / Tailwind CSS / GraphQL / Relay / WordPress / Git / JavaScript / CSS / Nuxt.js / Vue.js / Firebase

Environments にサービス ID を `MICROCMS_SERVICE_ID`、
API キーを `MICROCMS_API_KEY` として登録します。サービス ID は
`https://サービスID.microcms.io` のサービス ID 部分です。
サイト表示には `projects` の GET 権限を使用します。API入稿には PUT 権限も必要です。
キーはブラウザーに送信しません。

両変数が未設定の場合は既存の3件を表示します。設定後は microCMS の公開済み実績だけを
表示するため、切り替え前に既存の実績も入稿・公開してください。コンテンツIDを詳細URLに使用します。
既存の3件は以前のURLと同じコンテンツIDで登録しています。
画像が未登録なら、同じコンテンツIDのローカル画像を使用します。
実績は microCMS の登録日時が新しい順に表示します。トップページには最大3件、一覧ページには全件を表示します。

Cloudflare Pages の対象環境（Preview / Production）にも同じ環境変数を設定します。
このサイトは静的生成のため、公開・更新・削除後は Pages を再ビルドしてください。
自動反映する場合は、Pages の対象ブランチ用 Deploy Hook を作成し、その URL を
microCMS の Webhook に登録します。公開・更新・公開終了・削除を通知対象にします。
Deploy Hook の URL も秘密情報として扱ってください。

設定が片方だけの場合、API の取得に失敗した場合、コンテンツIDの重複や不正な値がある場合は
ビルドを停止します。microCMS 側で全件非公開にすると、一覧は空になり詳細ページも生成されません。

取得処理のテストは `mise exec -- node --experimental-strip-types --test tests/microcms.test.ts` で実行できます。

## Deployment

Cloudflare Workers (Static Assets) で自動デプロイされます。設定は [`wrangler.jsonc`](./wrangler.jsonc) に定義されており、`astro build` が出力する `dist/` を assets-only Worker として配信します（Worker スクリプトは持ちません）。

`main` ブランチへの push を [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) が検知し、自動でビルド・デプロイします。

### Release Workflow

1. `develop` ブランチで開発
2. リリースタグ (`v*`) をプッシュ
3. GitHub Actions が `develop` を `main` にマージ
4. Workers Builds が `main` ブランチを自動デプロイ

```bash
# リリース例
git tag v1.0.0
git push origin v1.0.0
```

## Author

**Ryo Ohshima** - FE Engineer

- GitHub: [@Ryo-Ohshima](https://github.com/Ryo-Ohshima)
- X: [@ryoohshima_](https://x.com/ryoohshima_)
- LinkedIn: [龍 大島](https://www.linkedin.com/in/龍-大島-178625351/)

## License

This project is private.
