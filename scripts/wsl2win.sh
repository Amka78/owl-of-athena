#!/usr/bin/env bash
set -euo pipefail

# WSL2 の expo dev サーバーを Windows の ElectroBun ラッパーから読む「dev サーバー分離」構成。
# Windows 側には Electrobun ラッパーだけの最小 shim（main.ts / config / package.json）を置き、
# アプリ本体のソース同期・Windows での web export は行わない。React 側の変更は WSL の HMR で即反映。
#
# 使い方: scripts/wsl2win.sh [shim先] [sync|install|setup|dev] [--dry-run]
#   package.json からは bun run desktop:wsl2win（dev）/ desktop:wsl2win:setup / desktop:wsl2win:sync。
#   shim先は初回 setup で .wsl2win.json に保存され、以後は省略できる。
#   dev は WSL で expo start --web を起動（または再利用）し、Windows で electrobun dev を起動する。

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

DEV_PORT="${OWL_DEV_PORT:-8081}"
DEV_URL="http://localhost:${DEV_PORT}"
SHIM_TEMPLATE_DIR="$ROOT_DIR/scripts/wsl2win"
# setup / 明示指定した shim パスを保存し、以後の引数省略時に参照する（マシン固有・gitignore 済み）
CONFIG_FILE="$ROOT_DIR/.wsl2win.json"

# --- i18n（LANG で ja / zh / en を切替） ---
LANG_CODE=ja
case "${LANG:-}" in
  ja*) LANG_CODE=ja ;;
  zh*) LANG_CODE=zh ;;
  *) LANG_CODE=en ;;
esac

declare -A MSGS
MSGS[ja:usage]=$'使い方: scripts/wsl2win.sh [shim先] [コマンド] [--dry-run]\n\n  WSL の expo dev サーバーを Windows の ElectroBun ラッパーから読みます。\n  Windows 側にはラッパーだけの最小 shim を置き、アプリ本体の同期や web export は不要です。\n  [shim先] は初回 setup で指定すると .wsl2win.json に保存され、以後は省略できます。\n  形式は /mnt/c/dev/owl-of-athena-win（WSL）または "C:\\dev\\owl-of-athena-win"（Windows）。\n  Windows 形式はバックスラッシュがシェルに解釈されるため、引用符で囲むか「C:/dev/owl-of-athena-win」で指定してください。\n\n  コマンド:\n    sync    shim（main.ts / electrobun.config.ts / package.json）を生成・同期\n    install Windows 側で bun install（electrobun のみ。Windows に bun が必須）\n    setup   sync + install（初回セットアップ。shim先を保存）\n    dev     shim 同期 + 必要時 install + WSL expo 起動 + Windows electrobun dev（既定）\n\n  package.json からは: bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win" / bun run desktop:wsl2win\n  --dry-run  同期の実行内容だけ表示します。\n  環境変数: OWL_DEV_PORT で dev サーバーのポートを変更（既定 8081）。'
MSGS[en:usage]=$'Usage: scripts/wsl2win.sh [shim-dir] [command] [--dry-run]\n\n  Loads the WSL expo dev server from the Windows ElectroBun wrapper.\n  The Windows side holds only a minimal wrapper shim; no app-source sync or web export is needed.\n  [shim-dir] is saved to .wsl2win.json on the first setup and can be omitted afterwards.\n  Use /mnt/c/dev/owl-of-athena-win (WSL form) or "C:\\dev\\owl-of-athena-win" (Windows form).\n  For the Windows form, quote it or use forward slashes (C:/dev/owl-of-athena-win), otherwise bash eats the backslashes.\n\n  Commands:\n    sync    Generate/sync the shim (main.ts / electrobun.config.ts / package.json)\n    install Run bun install on Windows (electrobun only; bun required on Windows)\n    setup   sync + install (initial bootstrap; saves shim-dir)\n    dev     Sync shim + install when needed + start WSL expo + Windows electrobun dev (default)\n\n  Via package.json: bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win" / bun run desktop:wsl2win\n  --dry-run  Only show what the sync would do.\n  Env: OWL_DEV_PORT changes the dev-server port (default 8081).'
MSGS[zh:usage]=$'用法: scripts/wsl2win.sh [shim目录] [命令] [--dry-run]\n\n  从 Windows 的 ElectroBun 包装器加载 WSL 的 expo 开发服务器。\n  Windows 侧只保留最小包装器 shim，无需同步应用源码或执行 web export。\n  [shim目录] 在首次 setup 时指定并保存到 .wsl2win.json，之后可省略。\n  格式为 /mnt/c/dev/owl-of-athena-win（WSL）或 "C:\\dev\\owl-of-athena-win"（Windows）。\n  Windows 格式的反斜杠会被 shell 吞掉，请加引号或改用正斜杠「C:/dev/owl-of-athena-win」。\n\n  命令:\n    sync    生成/同步 shim（main.ts / electrobun.config.ts / package.json）\n    install 在 Windows 侧执行 bun install（仅 electrobun，需要 Windows 版 bun）\n    setup   sync + install（首次初始化，保存 shim目录）\n    dev     同步 shim + 按需 install + 启动 WSL expo + Windows electrobun dev（默认）\n\n  通过 package.json: bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win" / bun run desktop:wsl2win\n  --dry-run  仅显示同步将要执行的内容。\n  环境变量: OWL_DEV_PORT 可更改开发服务器端口（默认 8081）。'

# エラー系メッセージは parse より前に定義する（parse 中に利用されるため）
MSGS[ja:err_bad_path]=$'パス形式を解釈できません: %s\n（WSL 形式 /mnt/... または Windows 形式 "C:\\..." / C:/... で指定）'
MSGS[en:err_bad_path]=$'Cannot parse path: %s\n(use /mnt/... or a quoted Windows path "C:\\..." / C:/...)'
MSGS[zh:err_bad_path]=$'无法解析路径: %s\n（请使用 /mnt/... 格式，或带引号的 "C:\\..." / C:/... 格式）'
MSGS[ja:err_bad_path_win]=$'Windows パスを解釈できません: %s\nシェルがバックスラッシュを解釈した可能性があります。\n引用符で囲って「"D:\\dev\\owl-of-athena-win"」にするか「D:/dev/owl-of-athena-win」とスラッシュ区切りで指定してください。'
MSGS[en:err_bad_path_win]=$'Cannot parse Windows path: %s\nThe shell may have eaten the backslashes.\nQuote it ("D:\\dev\\owl-of-athena-win") or use forward slashes (D:/dev/owl-of-athena-win).'
MSGS[zh:err_bad_path_win]=$'无法解析 Windows 路径: %s\n可能是 shell 吞掉了反斜杠。\n请加引号（"D:\\dev\\owl-of-athena-win"）或使用正斜杠形式（D:/dev/owl-of-athena-win）。'
MSGS[ja:err_no_path]=$'shim先が指定されておらず、保存済み設定（.wsl2win.json）もありません。\n初回は「bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win"」のようにパスを指定してください。'
MSGS[en:err_no_path]=$'No shim dir given and no saved config (.wsl2win.json).\nFor the first run specify a path, e.g. "bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win"".'
MSGS[zh:err_no_path]=$'未指定 shim目录，也没有已保存的配置（.wsl2win.json）。\n首次请指定路径，例如「bun run desktop:wsl2win:setup "C:\\dev\\owl-of-athena-win"」。'
MSGS[ja:path_loaded]=$'＝ 保存済み shim先を使用: %s'
MSGS[en:path_loaded]=$'= Using saved shim dir: %s'
MSGS[zh:path_loaded]=$'＝ 使用已保存的 shim目录: %s'
MSGS[ja:path_saved]=$'✓ shim先を保存しました: %s（以後はパス省略可）'
MSGS[en:path_saved]=$'✓ Saved shim dir: %s (path can be omitted next time)'
MSGS[zh:path_saved]=$'✓ 已保存 shim目录: %s（之后可省略路径）'

msg() {
  local key="$1"
  shift
  local fmt="${MSGS[$LANG_CODE:$key]:-$key}"
  printf '%s\n' "$(printf "$fmt" "$@")"
}

# --- 保存済み shim パスの読み書き ---
load_config_path() {
  [ -f "$CONFIG_FILE" ] || return 0
  CFG="$CONFIG_FILE" bun -e 'try{const c=JSON.parse(require("fs").readFileSync(process.env.CFG,"utf8"));if(c.shimDir)console.log(c.shimDir)}catch{}' 2>/dev/null
}
save_config_path() {
  CFG="$CONFIG_FILE" SHIM_DIR="$1" bun -e 'require("fs").writeFileSync(process.env.CFG,JSON.stringify({shimDir:process.env.SHIM_DIR},null,2)+"\n")'
}

# --- 引数解析 ---
DRY=0
MIRROR=""
CMD="dev"
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
    sync | install | setup | dev) CMD="$arg" ;;
    -h | --help) msg usage; exit 0 ;;
    *) MIRROR="$arg" ;;
  esac
done

# 明示指定が無ければ保存済み設定を参照する
ARG_MIRROR="$MIRROR"
if [ -z "$MIRROR" ]; then
  MIRROR="$(load_config_path)"
  if [ -n "$MIRROR" ]; then
    msg path_loaded "$MIRROR"
  fi
fi
if [ -z "$MIRROR" ]; then
  msg err_no_path
  exit 1
fi

# --- パス正規化（/mnt/... ⇔ C:\...） ---
WIN_MIRROR=""
WSL_MIRROR=""
if [[ "$MIRROR" =~ ^/mnt/[a-zA-Z]/ ]]; then
  WSL_MIRROR="$MIRROR"
  WIN_MIRROR="$(wslpath -w "$MIRROR")"
elif [[ "$MIRROR" =~ ^[a-zA-Z]:[/\\] ]]; then
  WIN_MIRROR="$(printf '%s' "$MIRROR" | tr '/' '\\')"
  WSL_MIRROR="$(wslpath -u "$WIN_MIRROR")"
elif [[ "$MIRROR" =~ ^[a-zA-Z]:[^/\\]*$ ]]; then
  # バックスラッシュをシェルに解釈された形（例: D:devowl-of-athena-win）の可能性が高い
  msg err_bad_path_win "$MIRROR"
  exit 1
else
  msg err_bad_path "$MIRROR"
  exit 1
fi

# 明示指定されたパスは保存して以後の引数省略に備える（dry-run 時は保存しない）
if [ -n "$ARG_MIRROR" ] && [ "$DRY" -eq 0 ]; then
  save_config_path "$WSL_MIRROR"
  msg path_saved "$WSL_MIRROR"
fi

MSGS[ja:err_unknown_cmd]=$'不明なコマンド: %s'
MSGS[en:err_unknown_cmd]=$'Unknown command: %s'
MSGS[zh:err_unknown_cmd]=$'未知命令: %s'
MSGS[ja:err_no_bun]=$'Windows 側で bun を確認できません（未インストール、または Windows コマンドが無応答）。\nPowerShell で「winget install Oven-sh.Bun」を実行してから再実行してください。'
MSGS[en:err_no_bun]=$'Cannot confirm bun on Windows (not installed, or the Windows command did not respond).\nRun "winget install Oven-sh.Bun" in PowerShell first.'
MSGS[zh:err_no_bun]=$'无法在 Windows 侧确认 bun（未安装，或 Windows 命令无响应）。\n请先在 PowerShell 中执行 "winget install Oven-sh.Bun"。'
MSGS[ja:err_no_electrobun_spec]=$'package.json から electrobun のバージョン specifier を取得できませんでした。'
MSGS[en:err_no_electrobun_spec]=$'Could not read the electrobun version specifier from package.json.'
MSGS[zh:err_no_electrobun_spec]=$'无法从 package.json 读取 electrobun 的版本 specifier。'
MSGS[ja:err_expo_not_ready]=$'WSL の expo dev サーバーが %s で応答しませんでした。\nログ: %s'
MSGS[en:err_expo_not_ready]=$'The WSL expo dev server did not respond at %s.\nLog: %s'
MSGS[zh:err_expo_not_ready]=$'WSL 的 expo 开发服务器未在 %s 响应。\n日志: %s'
MSGS[ja:sync_start]=$'▶ shim を同期中: %s → %s'
MSGS[en:sync_start]=$'▶ Syncing shim: %s → %s'
MSGS[zh:sync_start]=$'▶ 同步 shim: %s → %s'
MSGS[ja:sync_done]=$'✓ shim 同期完了: %s'
MSGS[en:sync_done]=$'✓ Shim synced: %s'
MSGS[zh:sync_done]=$'✓ shim 同步完成: %s'
MSGS[ja:dry_run]=$'（ドライラン: 実際には実行しません）'
MSGS[en:dry_run]=$'(dry-run: nothing will be executed)'
MSGS[zh:dry_run]=$'（dry-run: 不实际执行）'
MSGS[ja:install_run]=$'▶ Windows 側で bun install を実行します（electrobun のみ。初回は CLI/コアバイナリを取得します）'
MSGS[en:install_run]=$'▶ Running bun install on Windows (electrobun only; first run fetches CLI/core binaries)'
MSGS[zh:install_run]=$'▶ 正在 Windows 侧执行 bun install（仅 electrobun，首次会下载 CLI/核心二进制）'
MSGS[ja:install_skip]=$'＝ install は不要です（electrobun は導入済み）'
MSGS[en:install_skip]=$'= install skipped (electrobun already present)'
MSGS[zh:install_skip]=$'＝ 跳过 install（electrobun 已安装）'
MSGS[ja:expo_start]=$'▶ WSL で expo dev サーバーを起動します（%s）'
MSGS[en:expo_start]=$'▶ Starting the WSL expo dev server (%s)'
MSGS[zh:expo_start]=$'▶ 正在 WSL 启动 expo 开发服务器（%s）'
MSGS[ja:expo_reuse]=$'＝ 既存の dev サーバーを再利用します（%s）'
MSGS[en:expo_reuse]=$'= Reusing the existing dev server (%s)'
MSGS[zh:expo_reuse]=$'＝ 复用已有的开发服务器（%s）'
MSGS[ja:expo_ready]=$'✓ dev サーバー準備完了: %s'
MSGS[en:expo_ready]=$'✓ Dev server ready: %s'
MSGS[zh:expo_ready]=$'✓ 开发服务器就绪: %s'
MSGS[ja:dev_launch]=$'▶ Windows でデバッグビルドを起動します（画面は WSL の dev サーバーを読み込み）。Ctrl+C で停止'
MSGS[en:dev_launch]=$'▶ Launching the Windows debug build (it loads the WSL dev server). Ctrl+C to stop'
MSGS[zh:dev_launch]=$'▶ 正在 Windows 启动调试构建（加载 WSL 开发服务器）。Ctrl+C 停止'
MSGS[ja:setup_done]=$'✓ セットアップ完了。次回からは「bun run desktop:wsl2win」で起動できます（パス省略可）。'
MSGS[en:setup_done]=$'✓ Setup complete. From next time run "bun run desktop:wsl2win" (path can be omitted).'
MSGS[zh:setup_done]=$'✓ 初始化完成。下次可执行「bun run desktop:wsl2win」启动（可省略路径）。'

# --- ヘルパー ---
# Windows 側のカレントを shim にしてコマンドを実行する
win_run() {
  local label="$1"
  shift
  msg "$label"
  # cmd.exe は UNC（\\wsl.localhost\...）を起動ディレクトリにできない。
  # interop は /mnt/... のカレントを Windows パスへ翻訳してプロセスを起動するため、
  # shim を cwd にしたサブシェルから起動すれば cd も UNC 警告も不要になる。
  ( cd "$WSL_MIRROR" && cmd.exe /c "$*" )
}

win_has_bun() {
  # 一過性の interop ハング対策として 30 秒で打ち切る
  ( cd "$WSL_MIRROR" && timeout 30 cmd.exe /c "bun --version" ) >/dev/null 2>&1
}

# dev サーバーが HTTP で応答するか
dev_server_up() {
  curl -fsS -o /dev/null --max-time 3 "$DEV_URL" 2>/dev/null
}

# ルートの package.json から electrobun の specifier を読む
electrobun_spec() {
  bun -e 'const p=JSON.parse(require("fs").readFileSync("package.json","utf8"));const s=(p.optionalDependencies&&p.optionalDependencies.electrobun)||(p.dependencies&&p.dependencies.electrobun);if(!s)process.exit(1);console.log(s)'
}

# --- shim 同期 ---
cmd_sync() {
  echo "# ROOT: $ROOT_DIR"
  echo "# SHIM(WSL): $WSL_MIRROR"
  echo "# SHIM(WIN): $WIN_MIRROR"
  msg sync_start "$ROOT_DIR" "$WSL_MIRROR"
  [ "$DRY" -eq 1 ] && msg dry_run

  local spec
  spec="$(electrobun_spec)" || { msg err_no_electrobun_spec; exit 1; }

  if [ "$DRY" -eq 1 ]; then
    echo "  mkdir -p $WSL_MIRROR/src-electrobun"
    echo "  cp src-electrobun/main.ts -> $WSL_MIRROR/src-electrobun/main.ts"
    echo "  cp scripts/wsl2win/electrobun.config.ts -> $WSL_MIRROR/electrobun.config.ts"
    echo "  generate $WSL_MIRROR/package.json (electrobun: $spec)"
    msg sync_done "$WSL_MIRROR"
    return
  fi

  mkdir -p "$WSL_MIRROR/src-electrobun"
  cp "$ROOT_DIR/src-electrobun/main.ts" "$WSL_MIRROR/src-electrobun/main.ts"
  cp "$SHIM_TEMPLATE_DIR/electrobun.config.ts" "$WSL_MIRROR/electrobun.config.ts"
  cat > "$WSL_MIRROR/package.json" <<EOF
{
  "name": "owl-of-athena-win-shim",
  "private": true,
  "type": "module",
  "dependencies": {
    "electrobun": "$spec"
  },
  "scripts": {
    "dev": "electrobun dev"
  }
}
EOF
  msg sync_done "$WSL_MIRROR"
}

cmd_install() {
  win_has_bun || { msg err_no_bun; exit 1; }
  win_run install_run "bun install"
}

cmd_setup() {
  cmd_sync
  cmd_install
  msg setup_done "$MIRROR"
}

# --- WSL expo dev サーバーの起動/再利用 ---
EXPO_PID=""
EXPO_LOG=""
start_wsl_expo() {
  if dev_server_up; then
    msg expo_reuse "$DEV_URL"
    return
  fi
  msg expo_start "$DEV_URL"
  EXPO_LOG="$(mktemp /tmp/owl-expo-XXXXXX.log)"
  # setsid でプロセスグループ化し、終了時にグループごと停止できるようにする
  setsid bunx expo start --web --port "$DEV_PORT" >"$EXPO_LOG" 2>&1 &
  EXPO_PID=$!
  local i
  for i in $(seq 1 60); do
    if dev_server_up; then
      msg expo_ready "$DEV_URL"
      return
    fi
    sleep 1
  done
  msg err_expo_not_ready "$DEV_URL" "$EXPO_LOG"
  exit 1
}

stop_wsl_expo() {
  if [ -n "$EXPO_PID" ]; then
    kill -- "-$EXPO_PID" 2>/dev/null || kill "$EXPO_PID" 2>/dev/null || true
  fi
}

cmd_dev() {
  cmd_sync
  if [ -d "$WSL_MIRROR/node_modules/electrobun" ]; then
    msg install_skip
  else
    cmd_install
  fi
  start_wsl_expo
  trap stop_wsl_expo EXIT
  win_has_bun || { msg err_no_bun; exit 1; }
  win_run dev_launch "set OWL_DEV_URL=$DEV_URL&& bunx electrobun dev"
}

case "$CMD" in
  sync) cmd_sync ;;
  install) cmd_install ;;
  setup) cmd_setup ;;
  dev) cmd_dev ;;
  *)
    msg err_unknown_cmd "$CMD"
    exit 1
    ;;
esac
