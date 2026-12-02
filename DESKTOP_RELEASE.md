# Electrobun デスクトップ版を手動リリースする

`.github/workflows/release-desktop.yml` を GitHub Actions から手動実行し、Linux / Windows / macOS のビルドを GitHub Release に添付する手順です。日常の検証用には `.github/workflows/canary-desktop.yml` が `main` push / 手動実行で Canary ビルドを作ります。

## Canary ビルド

- ワークフロー: **Canary Desktop Build (Electrobun)**
- `main` への push では実行せず、**GitHub Actions からの手動実行のみ**
- 入力 `version` は任意。空なら `1.0.0-canary.<GitHub run number>` を使う
- ビルドは `bunx electrobun build --env=canary`
- 成果物は Actions の `canary-linux` / `canary-windows` / `canary-macos` アーティファクトに7日間保存する
- すべて成功すると `v<version>` の GitHub **Pre-Release** を作成し、配布物を添付する。既存タグならアセットを上書きする
- `baseUrl` が未設定のため、Electrobun の差分パッチ生成はスキップされる

```bash
EXPO_NO_DOTENV=1 \
EXPO_PUBLIC_SUPABASE_URL=... \
EXPO_PUBLIC_SUPABASE_ANON_KEY=... \
ELECTROBUN_APP_VERSION=1.0.0-canary.local \
bunx expo export --platform web --output-dir dist
bunx electrobun build --env=canary
```

Canary の出力例: `canary-linux-x64-OwlofAthena-canary-Setup.tar.gz`、`canary-linux-x64-OwlofAthena-canary.tar.zst`、`canary-linux-x64-update.json`。

## 安定版リリース

## 前提

- リポジトリ: `Amka78/owl-of-athena`
- ワークフロー: **Release Desktop (Electrobun)**（`workflow_dispatch`）
- リリースタグは入力したバージョンに `v` を付けたもの（例: `1.1.0` → `v1.1.0`）
- リポジトリシークレットに以下が必要
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `GITHUB_TOKEN` はワークフローの `permissions: contents: write` で Release 作成に使う。
- Canary の Pre-Release も同じシークレットと権限を使う。

## 実行方法

1. GitHub の Actions → **Release Desktop (Electrobun)** → Run workflow
2. `version` に `1.1.0` のような値を入力する（`v` は付けない）
3. 実行すると次の3ジョブが並列で走る
   - Linux x64（ubuntu-latest）
   - Windows x64（windows-latest）
   - macOS（macos-latest）
4. すべて成功すると `v<version>` の GitHub Release が作成され、各 OS の配布物が添付される。既存タグがある場合はアセットを上書きする。

## ビルド内容

各ランナーで以下を実行する。

```bash
bun install --frozen-lockfile
bunx expo export --platform web --output-dir dist
bunx electrobun build --env=stable
```

- `EXPO_NO_DOTENV=1` を付け、CI では `.env` を読まずに Actions シークレットを使う。
- `ELECTROBUN_APP_VERSION` に入力バージョンを渡し、`electrobun.config.ts` の `app.version` と `update.json` に反映する。
- `dist` は `electrobun.config.ts` の `build.copy` で `Resources/app/dist` へ入る。
- 配布物は `dist-desktop-artifacts/` に出力される。ファイル名は `stable-<os>-<arch>-...` で、Linux は `Setup.tar.gz` / 更新用 `tar.zst`、Windows は `Setup.exe`、macOS は `dmg` など。

## ローカルで安定版リリースビルドを確認する

Linux では GTK / WebKit の開発パッケージが必要。

```bash
sudo apt-get install -y libgtk-3-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev
EXPO_NO_DOTENV=1 \
EXPO_PUBLIC_SUPABASE_URL=... \
EXPO_PUBLIC_SUPABASE_ANON_KEY=... \
ELECTROBUN_APP_VERSION=1.1.0 \
bun run build:desktop:release
```

出力先:

- アプリ本体: `dist-desktop/stable-<os>-<arch>/`
- 配布物: `dist-desktop-artifacts/`

`dist-desktop/` と `dist-desktop-artifacts/` は `.gitignore` 済み。

## Windows 版をローカルでデバッグする（dev サーバー分離）

ElectroBun のランタイムは OS 固有のため、Windows 版のウィンドウは Windows 側の bun で動かす必要がある。
一方、画面（React Native Web）は **WSL 側の expo dev サーバー**を Windows の Electrobun が `http://localhost:<port>` で読む。
WSL2 の localhost 転送（Windows → WSL）が有効なら、アプリ本体のソースを Windows へ同期する必要は無い。

Windows 側に置くのは **Electrobun ラッパーだけの最小 shim**（`src-electrobun/main.ts` / `electrobun.config.ts` / electrobun のみの `package.json`）。
`main.ts` は `OWL_DEV_URL` が設定されていればその URL を、未設定なら本番の `dist/index.html` を読む。

```bash
# 初回（shim 生成 + Windows で bun install。Windows に bun が必須: winget install Oven-sh.Bun）
# Windows パスは引用符で囲むか、スラッシュ区切り（D:/dev/...）で指定する（バックスラッシュは bash に解釈される）
bun run desktop:wsl2win:setup "C:\dev\owl-of-athena-win"

# 2 回目以降（shim 同期 + 必要時 install + WSL expo 起動 + Windows electrobun dev）
bun run desktop:wsl2win

# shim 同期だけ / ドライラン
bun run desktop:wsl2win:sync
bash scripts/wsl2win.sh sync --dry-run
```

- **shim パスは初回 `setup`（または明示指定した任意のコマンド）で `.wsl2win.json` に保存**され、以後はパスを省略できる（マシン固有のため gitignore 済み）。保存済みパスは正規化後の WSL 形式（`/mnt/c/...`）。
- 直接実行も可能: `scripts/wsl2win.sh [shim先] [sync|install|setup|dev] [--dry-run]`。パス省略時は保存済みを参照し、未保存ならエラーで案内する。

- `dev` は WSL で `expo start --web --port 8081` を起動し（既に同ポートで応答があれば再利用）、Windows で `OWL_DEV_URL=http://localhost:8081 bunx electrobun dev` を起動する。終了時は WSL の expo も停止する。
- ポートは `OWL_DEV_PORT` で変更できる（既定 8081）。
- shim 先は `/mnt/c/dev/...` または `C:\dev\...` 形式で指定する。アプリ本体のソースや `.env` は Windows へ同期しない（Supabase キーは WSL 側の expo が読む）。
- Windows 側の `bun install` は electrobun のみ。CLI / コアバイナリは electrobun が GitHub Releases からプラットフォーム別に自動取得する。
- React 側の変更は WSL の HMR で即反映。`src-electrobun/main.ts` の変更は `dev` を再実行（shim 再同期 + electrobun 再起動）で反映。
- ウィンドウは Windows デスクトップに表示される（WSL 内では出ない）。
- Windows 版の**配布ビルド**はこのスクリプトでは作らない。CI（`release-desktop.yml` / `canary-desktop.yml`）の Windows アーティファクトを使う。

## Aurora メニュー（デスクトップ版のデバイス保守）

参照実装（iwinks-desktop-app）と同じく、デバイス保守はネイティブメニューバーの **Aurora** メニューに配置している（`src-electrobun/main.ts`）。

- **Firmware Info** … 接続中端末の OS 情報ダイアログ。未接続時は案内が出る
- **Reset Device** / **Format SD Card** … 確認ダイアログ後に `os-reset` / `sd-format` を実行。未接続時は案内が出る
- メニュークリックはビュー側の `window.__owlAuroraMenu`（`src/services/DesktopMenuBridge.ts`）に渡り、モバイルの Aurora デバイス画面と同じ `DeviceMaintenanceService` の確認・実行フローを使う
- メニュー項目は接続状態に関わらず有効（未接続時はメニュー側ではなくビュー側で案内を表示する）

## 注意点

- コード署名・公証は未設定。macOS は Gatekeeper、Windows は SmartScreen の警告が出る可能性がある。配布時に署名が必要なら Apple Developer ID / Windows 証明書を追加する。
- macOS の DMG 作成は macOS ランナーでのみ行う。Windows / Linux へクロスビルドはしない。
- Linux のビルドは GTK ネイティブラッパーを使う。ubuntu-latest に開発パッケージを入れているが、デスクトップ環境のない CI では実行時テストはできない。
- `bun install --frozen-lockfile` のため、`package.json` の依存や overrides を変えたら `bun install` で `bun.lock` も更新してコミットする。
- 署名や公証を有効化するときは `electrobun.config.ts` の `mac.codesign` / `mac.notarize` と証明書シークレットを追加する。