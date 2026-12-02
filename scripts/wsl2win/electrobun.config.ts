import type { ElectrobunConfig } from "electrobun";

// Windows 側デバッグ用の最小 shim 設定。
// 画面は WSL 側の expo dev サーバー（OWL_DEV_URL）を読むため dist のコピーは無い。
// 本番ビルドはリポジトリ直下の electrobun.config.ts を使う（CI / WSL）。
const config: ElectrobunConfig = {
    app: {
        name: "Owl of Athena",
        identifier: "org.iwinks.owl-of-athena",
        version: process.env.ELECTROBUN_APP_VERSION ?? "0.0.0-dev",
    },
    build: {
        bun: {
            entrypoint: "./src-electrobun/main.ts",
        },
        buildFolder: "./dist-desktop",
        artifactFolder: "./dist-desktop-artifacts",
    },
};

export default config;
