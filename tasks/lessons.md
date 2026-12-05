# Lessons（教訓）

このファイルは、ユーザーからの修正・指摘から得た再発防止の教訓を記録する。

## 環境・ツール

### Node のバージョン管理は `mise`（nvm ではない）
- **発生**: Astro アップグレード時に `nvm use` で Node を切り替えようとしたが `command not found: nvm` となった。実際の Node は `~/.local/share/mise/installs/node/...` 配下にあり、`mise` で管理されていた。
- **教訓**: この環境で Node/pnpm を特定バージョンで実行する際は `mise exec -- <cmd>`（例: `mise exec -- pnpm install`）を使う。`.nvmrc` / `.node-version` は mise が idiomatic に解釈するため、バージョン pin の手段としては有効。
- **補足**: バージョンを pin する際は実在・インストール済みの patch を確認してから指定する（例: 未リリースの Node 26 を要求された際、`mise ls` で利用可能版を確認して 24.14.1 に確定した）。

## Astro アップグレード

### pnpm の supply-chain ポリシーが `pnpm-workspace.yaml` を自動生成する
- **発生**: Astro 7 へ更新後の `pnpm install` で `pnpm-workspace.yaml` が新規生成され、`allowBuilds`（sharp/esbuild のビルド許可）が未設定プレースホルダのまま残った。
- **教訓**: ネイティブモジュール（sharp など）は `allowBuilds: true` を明示しないとビルドスクリプトが走らず、`astro build` の画像最適化が失敗し得る。生成された `allowBuilds` を `true` に設定して再 install すること。リリース直後のパッケージは `minimumReleaseAgeExclude` で除外される。

## Git / リモート操作

### エラー文言を額面通り読む（「権限制限」と早合点しない）
- **状況**: `git push` が `ssh: Could not resolve hostname github-official` で失敗。その後の `git config` / `git remote -v` がツールの permission プロンプトで弾かれたのを見て、拙者は「worktree に権限制限がかかっている」と誤った結論を出し、ユーザーに手動対応を促してしまった。
- **ミス**: 真因はエラーメッセージが明示していた「SSH ホストエイリアス `github-official` が `~/.ssh/config` に存在しない」こと。permission プロンプトでの拒否は一時的な確認であって恒久的な制限ではない。
- **原因**: エラー文言（hostname 解決失敗）という一次情報を読まず、二次的な現象（permission 拒否）から飛躍して結論づけた。
- **再発防止ルール**:
  1. push/remote 系のエラーは**まずエラー文言を逐語で読む**。`Could not resolve hostname X` は「X という SSH エイリアスが未定義」を意味する。`~/.ssh/config` の `Host` エイリアスを確認すること。
  2. ツールの permission 拒否を「環境の制限」と結論しない。別の切り口（同コマンドの再試行、`gh` 経由、リモート URL の確認）を試すこと。
  3. remote URL の変更・push は外向きで取り返しがつきにくい。owner/repo を `gh repo view <owner>/<repo>` で**実在確認してから**実行すること（push 先誤りの防止）。
- **このプロジェクトの確定情報**: 正しい remote は `git@github:ryoohshima/portfolio.git`（SSH エイリアス `github` → github.com、owner は gh アクティブアカウント `ryoohshima`）。デフォルトブランチは `develop`、リポジトリは private。
- **関連ファイル**: `~/.ssh/config`（Host エイリアス定義）、worktree の `.git/config`（remote.origin.url）。

## サプライチェーン / セキュリティ

### メジャーアップグレードで入る新規パッケージは push 前に一次検証する
- **状況**: Astro v7 アップグレードの push 後、自動セキュリティレビューが3件を指摘（`@astrojs/markdown-satteri` の suspicious new dependency、`pnpm-workspace.yaml` の release-age バイパス、`@bruits/satteri-*` の見慣れぬスコープのネイティブバイナリ）。
- **原因**: メジャーバージョンアップで新デフォルト実装（v7 の Rust 製 Markdown エンジン Satteri）が透過的に追加され、`minimumReleaseAgeExclude` で release-age ゲートをバイパスする pnpm-workspace.yaml が自動生成された。新スコープのネイティブバイナリが release-age をバイパスして突然入る外形は、サプライチェーン攻撃と区別がつかない。
- **再発防止ルール**:
  1. 依存の release-age バイパス（`minimumReleaseAgeExclude` 等）が自動生成されたら、**push 前に**対象パッケージを npm レジストリで一次検証する: `npm view <pkg> repository.url maintainers` で repository が公式 org（例 `withastro/astro`）か、maintainer が既知のコアメンバーか、本体が直接依存しているか（`npm view <parent> dependencies`）を確認。
  2. 検証結果（repository・maintainer・親依存・integrity pin の有無）を **PR 本文に明記**し、レビュアーが追跡できるようにする。
  3. 「公式フレームワークの依存だから安全」と外形だけで決めつけない。release-age バイパス＋新スコープのネイティブバイナリは特に慎重に裏取りする。
  4. release-age 保護を厳守したい状況では、バイパスせずリリースから一定期間待ってから再 install する選択肢も提示する。
- **このプロジェクトの確定情報**: `@astrojs/markdown-satteri`（withastro/astro 公式、astro@7 が直接依存）と `@bruits/satteri-*`（Rust 製 Markdown エンジン、Astro コア princesseuh が maintainer）は正規。Astro v7 の新デフォルト Markdown プロセッサ「Sätteri」関連。
- **関連ファイル**: `pnpm-workspace.yaml`（`minimumReleaseAgeExclude` / `allowBuilds`）、`pnpm-lock.yaml`（integrity ハッシュ）。

### microCMS の環境変数は登録済みの名前に揃える
- **発生**: 導入時に `MICROCMS_SERVICE_DOMAIN` と `.env.example` を用意したが、ユーザーは Environments に `MICROCMS_SERVICE_ID` と `MICROCMS_API_KEY` を登録した。
- **再発防止**: 登録済みの変数名を優先し、コードと手順を揃える。Environments で管理する運用では、不要な `.env.example` を残さない。

### CMS のフィールド名を推測で決めない
- **発生**: ユーザーの「スキルの選択肢」を既存データの `tags` と解釈したが、対象は `projects.skills` だった。
- **再発防止**: 入稿先の実フィールド名を確認し、CMS の `skills` を表示用の `tags` に変換する。スキーマ取得が権限不足なら未確認であることを明記し、ローカルの命名だけから確定しない。

### コンテンツIDでURLを維持し、専用slugフィールドを要求しない
- **発生**: 実際のスキーマを取得できていない状態で、`slug` フィールドと追加権限を要求した。ユーザーは `slug` を設けず、APIキーも許容される最大権限に設定していた。
- **再発防止**: スキーマにない項目を必須にしない。URL識別には microCMS 標準のコンテンツIDを使用する。管理APIの403だけでユーザーの設定不足と断定せず、利用可能なコンテンツAPIの応答を根拠に対応する。

### microCMS への書き込みは再取得してフィールド単位で確認する
- **発生**: skills を配列で送って作成APIは成功したが、GETでは3件とも空配列だった。
- **再発防止**: 作成成功だけで全項目の登録完了としない。公開APIから再取得し、特にセレクト値が保持されたか照合する。空配列の原因はスキーマを確認するまで断定しない。

### 一覧ページには明示的な戻る導線を設ける
- **発生**: プロジェクト一覧を追加したが、トップへ戻るリンクをロゴだけに頼り、ユーザーから戻る導線がないと指摘された。
- **再発防止**: 新しい下層ページには、見える位置に戻り先を明示したリンクを設ける。往路と復路を両方確認する。

### 下層ページを追加するときは既存ページの構成に揃える
- **発生**: 一覧ページと戻るリンクを追加する際、about ページの構成を確認せず、ヘッダー・余白・幅・戻る文言を独自に実装した。
- **再発防止**: 下層ページの実装前に about / icon など既存の同階層ページを確認する。配置・コンテナ幅・余白・戻り先・文言を既存パターンに合わせる。

### X の連絡先はユーザーが指定した現行ハンドルに揃える
- **発生**: サイトと README に旧ハンドル `@Ryo_Ohshima_` が残っており、ユーザーから `@ryoohshima_` と訂正された。
- **再発防止**: X の現行連絡先は `https://x.com/ryoohshima_`。変更時は表示箇所と README を検索して揃える。

### タイピング表示の幅は実際の文字幅に合わせる
- **発生**: ヒーローの `FE ENGINEER` が、文字間隔を含まない固定幅 `12ch` によって途中で切れていた。
- **再発防止**: 表示要素の自然な幅を保ち、`clip-path` で文字を順に表示する。PC幅とスマートフォン幅で、アニメーション終了時に全文が収まるか確認する。

### LinkedIn の連絡先はユーザー指定の現行プロフィールに揃える
- **発生**: サイトと README に旧プロフィールの URL が残っていた。
- **再発防止**: LinkedIn は `https://www.linkedin.com/in/ryo-ohshima-71b3a5454?trk=contact-info` を使用し、サイトと README を揃える。
