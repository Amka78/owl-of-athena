import path from "node:path";
import { createRequire } from "node:module";
import { storyNameFromExport, toId } from "@storybook/csf";

const stubs = (name: string) => path.resolve(import.meta.dirname, "stubs", name);

// @react-navigation/native の実エントリ（stubs/rn/navigation.ts が全 API を
// 再エクスポートするための解決済み絶対パス）。
const require = createRequire(import.meta.url);
const rnNativeRealPath = path.join(
    path.dirname(require.resolve("@react-navigation/native/package.json")),
    "lib/module/index.js",
);

// expo-modules-core の build/ts-declarations 配下は型定義専用の空ファイル群
// （export {} のみ）。preview ビルドがこれをランタイム import すると
// MISSING_EXPORT で失敗するため、load フックで実装済みクラスの stub に差し替える
// （.storybook/vitest.config.mts と同じ方式）。
const expoModulesTsDeclarationsStub: any = {
    name: "expo-modules-ts-declarations-stub",
    enforce: "pre",
    load(id: string) {
        if (id.includes("/expo-modules-core/build/ts-declarations/")) {
            return `
export class EventEmitter {
    addListener() { return { remove: () => {} }; }
    removeAllListeners() {}
    emit() {}
}
export class NativeModule {}
export class SharedObject {}
export class SharedRef {}
`;
        }
        return null;
    },
};

// Metro 式の require("../../assets/...") を vite でも解決できる URL に変換する。
// SoundManager がモジュール初期化時に require を実行し、dev ブラウザには require が
// 無いため落ちる（アセット読み込み自体は表示に不要なので URL 解決で十分）。
const assetsRequireStub: any = {
    name: "assets-require-stub",
    transform(code: string, id: string) {
        if (!/\.(ts|tsx|js|jsx)$/.test(id) || !code.includes("require(")) return null;
        return code.replace(
            /require\(\s*(["'])(.+?\.(?:m4a|mp3|wav|png|jpg|jpeg))\1\s*\)/g,
            (_m: string, _q: string, assetPath: string) =>
                `new URL(${JSON.stringify(assetPath)}, import.meta.url).href`,
        );
    },
};

// ページストーリーへ parameters.__id を注入する。main.js の experimental_indexers が
// index エントリの title をカテゴリ共通の Pages/<端末サイズ> へ書き換えるため、
// プレビュー側の照合 id をページ固有に保つにはモジュール側の __id が必須。
// この Storybook 10.6 の csf-plugin は __id を注入しない（docs のみ）ため、
// ここで toId(meta の title, エクスポート名) を計算して注入する（index 側の
// デフォルト __id と同値になる）。注入対象は pages ストーリーのみ。
const pagesCsfIdInjector: any = {
    name: "pages-csf-id-injector",
    enforce: "post",
    transform(code: string, id: string) {
        if (!/[/\\]src[/\\]stories[/\\]pages[/\\].*\.stories\.tsx$/.test(id)) return null;
        const metaTitle = [...code.matchAll(/title:\s*"([^"]+)"/g)].at(-1)?.[1];
        if (!metaTitle || !/^Pages\/[^/]+$/.test(metaTitle)) return null;
        const exportNames = [...code.matchAll(/export const (Mobile|Tablet|Desktop|MobileLandscape|TabletLandscape)\b/g)].map(
            (m) => m[1],
        );
        if (!exportNames.length) return null;
        const assignments = exportNames
            .map(
                (name) =>
                    `${name}.parameters = { ...(${name}.parameters || {}), __id: ${JSON.stringify(
                        // index 側（デフォルト CSF indexer）は表示名
                        // （storyNameFromExport: "MobileLandscape" → "Mobile Landscape"）で
                        // toId するため、同じ関数を通して照合 id を一致させる
                        // （Mobile/Tablet/Desktop は表示名も同じなので影響なし）。
                        toId(metaTitle, storyNameFromExport(name)),
                    )} };`,
            )
            .join("\n");
        return `${code}\n${assignments}\n`;
    },
};

// Vite configuration for the Storybook (react-vite builder). Referenced from
// .storybook/main.js via framework.options.builder.viteConfigPath.
//
// react-native とその周辺（safe-area-context / gesture-handler / slider など）の
// 解決は .storybook/vitest.config.mts と同じ戦略を取る:
//   - bare "react-native" は react-native-web を再エクスポートする shim
//     （stubs/rn/react-native-shim.ts）へ。codegenNativeComponent 等の
//     ネイティブ境界 API を stub で補完する。
//   - react-native 内部サブパス（Libraries/...）の import は Vite の文字列 alias が
//     prefix 一致で先勝ちするため、bare より先に個別 alias（stubs/rn/）を並べる。
// ページ内の本物の useWindowDimensions は dev では react-native-web の
// ウィンドウサイズ（iframe 600×760 等）を返し、実寸フレーム（375×800 等）を
// はみ出す（TextBox の幅 = dimens.width-96、Welcome の isLargeWidth 分岐などが
// ウィンドウ基準になる）。resolve.alias は相対 import には適用されないため、
// resolveId フックで src/hooks/useWindowDimensions への import を dev 用スタブへ
// 差し替える。スタブは pages ストーリーのみ deviceSize の端末サイズを返し、
// それ以外は実フックと同一の計算で従来どおり振る舞う（vitest では story の
// vi.mock が効くため vitest.config には無い）。
const useWindowDimensionsStub: any = {
    name: "use-window-dimensions-stub",
    enforce: "pre",
    resolveId(source: string, importer?: string) {
        if (String(source).includes("useWindowDimensions")) {
            console.log("[SB_DIMS_STUB] source=", JSON.stringify(source), "importer=", importer?.split("/").slice(-4).join("/"));
        }
        const fromSrc = typeof importer === "string" && importer.includes("/src/");
        if (!fromSrc) return null;
        // 相対 import（"../hooks/useWindowDimensions" 系）と、バレル
        //（src/hooks/index.ts の "./useWindowDimensions"）を対象にする。
        // スタブ自身の型 import（"../../../src/hooks/useWindowDimensions"）には
        // マッチしない。
        if (source === "./useWindowDimensions" || /^(?:\.\.\/)+hooks\/useWindowDimensions$/.test(source)) {
            return path.resolve(import.meta.dirname, "./stubs/dev/useWindowDimensions.ts");
        }
        return null;
    },
};

export default {
    plugins: [
        expoModulesTsDeclarationsStub,
        assetsRequireStub,
        pagesCsfIdInjector,
        useWindowDimensionsStub,
    ],
    resolve: {
        // Expo modules ship browser builds; without this, their node entries pull
        // in expo-modules-core's TypeScript declarations as if they were runtime.
        mainFields: ["browser", "module", "main"],
        // Platform-specific source resolution: prefer ".web.*" variants, never
        // ".native.*" (mirrors Metro's web resolution).
        extensions: [
            ".web.tsx",
            ".web.ts",
            ".web.jsx",
            ".web.js",
            ".mjs",
            ".js",
            ".mts",
            ".ts",
            ".jsx",
            ".tsx",
            ".json",
        ],
        alias: [
            // react-native 内部のサブパスはネイティブ境界の deps (safe-area-context,
            // slider, gesture-handler 等) が import する。bare react-native より先に
            // 解決する必要がある（Vite の文字列 alias は prefix 一致で先勝ち）。
            {
                find: "react-native/Libraries/Utilities/codegenNativeComponent",
                replacement: stubs("rn/codegen-native-component.ts"),
            },
            {
                find: "react-native/Libraries/NativeComponent/NativeComponentRegistry",
                replacement: stubs("rn/native-component-registry.ts"),
            },
            {
                find: "react-native/Libraries/NativeComponent/ViewConfigIgnore",
                replacement: stubs("rn/view-config-ignore.ts"),
            },
            {
                find: "react-native/Libraries/Renderer/shims/ReactNativeViewConfigRegistry",
                replacement: stubs("rn/react-native-view-config-registry.ts"),
            },
            {
                find: "react-native/Libraries/Renderer/shims/ReactFabric",
                replacement: stubs("rn/react-fabric.ts"),
            },
            {
                find: "react-native/Libraries/StyleSheet/processColor",
                replacement: stubs("rn/process-color.ts"),
            },
            {
                find: "react-native/Libraries/Image/resolveAssetSource",
                replacement: stubs("rn/resolve-asset-source.ts"),
            },
            {
                find: "react-native/Libraries/Pressability/PressabilityDebug",
                replacement: stubs("rn/pressability-debug.ts"),
            },
            {
                find: "react-native/Libraries/ReactNative/AppContainer",
                replacement: stubs("rn/app-container.ts"),
            },
            {
                find: "react-native/Libraries/ReactNative/ReactFabricPublicInstance/ReactFabricPublicInstance",
                replacement: stubs("rn/react-fabric-public-instance.ts"),
            },
            // The real react-native ships Flow syntax that Vite cannot consume;
            // replace it with the react-native-web shim (+ native-boundary API
            // shims like codegenNativeComponent / TurboModuleRegistry).
            {
                find: "react-native",
                replacement: stubs("rn/react-native-shim.ts"),
            },
            // dev では story の vi.mock が効かないため、navigation 系フックを no-op へ
// 差し替える（vitest では本物 + vi.mock を使うため vitest.config には無い）。
// 完全一致 regex にしてあるのは、スタブ内部（__rn_native_real__）から本物の
// @react-navigation/native を参照するため（素の文字列 alias だと再帰する）。
            {
                find: /^@react-navigation\/native$/,
                replacement: stubs("rn/navigation.ts"),
            },
            {
                find: "__rn_native_real__",
                replacement: rnNativeRealPath,
            },
            // node の stream は browser では外部化される。AuroraTransformBinary が
            // import 時点で extends Transform するため、import 成立用の stub を提供。
            { find: "stream", replacement: stubs("rn/stream.ts") },
            // node の stream は browser では外部化される。AuroraTransformBinary が
            // import 時点で extends Transform するため、import 成立用の stub を提供。
            { find: "stream", replacement: stubs("rn/stream.ts") },
            // CJS パッケージ invariant: dev の素通し transform では default export が
            // 提供されず "does not provide an export named 'default'" になるため、
            // 自己完結の ESM stub に差し替える（vitest browser 側と同じ方式）。
            { find: "invariant", replacement: stubs("rn/invariant.ts") },
            // vitest: ストーリーファイルの vi.mock は vitest テスト環境でのみ機能する。
            // dev サーバ（storybook 本体）ではテスト環境が無く、pre-bundle された
            // vitest が "customEqualityTesters is undefined" でクラッシュするため
            // no-op スタブに差し替える（ブラウザテストは vitest.config.mts 経由で
            // 実物の vitest を使うため影響なし）。
            { find: "vitest", replacement: stubs("rn/vitest-stub.ts") },
            // react-native-reanimated: dev の素通し transform では
            // scripts/validate-worklets-version（CJS）等が壊れる。vitest browser 側と
            // 同じ ESM stub に差し替える（完全一致 regex でサブパスを誤って書き換えない）。
            { find: /^react-native-reanimated$/, replacement: stubs("rn/reanimated.ts") },
            {
                find: "react-native-reanimated/src/createAnimatedComponent/NativeEventsManager",
                replacement: stubs("rn/reanimated-native-events-manager.ts"),
            },
            {
                find: "react-native-reanimated/scripts/validate-worklets-version",
                replacement: stubs("rn/reanimated-validate-worklets-version.ts"),
            },
            // react-native-worklets: アプリ画面の import 経由で読み込まれ、web 上で
            // getUIRuntimeHolder を throw する。reanimated 同様 ESM stub に置換する。
            { find: "react-native-worklets", replacement: stubs("rn/reanimated.ts") },
            // react-native-gesture-handler: v3 Gesture API がネイティブブリッジを要求し
            // web で壊れる。アプリは TouchableOpacity / ScrollView しか使わないため
            // react-native-web の再エクスポートへ差し替える（vitest browser 側と同じ）。
            {
                find: "react-native-gesture-handler",
                replacement: stubs("rn/gesture-handler.ts"),
            },
            // Native-only component: render a host stub on web.
            {
                find: "@react-native-community/datetimepicker",
                replacement: path.resolve(import.meta.dirname, "./stubs/datetimepicker.tsx"),
            },
            // expo-modules-core's entry imports a type-only ts-declarations module
            // that cannot be bundled; stub just that subpath (regex because the
            // import is relative and resolves to an absolute path).
            {
                find: /expo-modules-core\/build\/ts-declarations/,
                replacement: path.resolve(
                    import.meta.dirname,
                    "./stubs/expo-modules-core-ts-declarations.ts",
                ),
            },
            // react-native-svg: prefer its web variant (avoids fabric native
            // modules that import RN APIs react-native-web does not provide).
            {
                find: "react-native-svg",
                replacement: "react-native-svg/lib/module/ReactNativeSVG.web.js",
            },
            // expo 系: dev でも app 画面の run に乗ってくる。native モジュール・app config
            // 注入を要求して壊れるものは vitest browser 側と同じ stub に差し替える。
            // （expo 本体は async-require/HMR が native platform と node 依存を要求）
            { find: /^expo$/, replacement: path.resolve(import.meta.dirname, "./stubs/expo.ts") },
            { find: "expo-asset", replacement: path.resolve(import.meta.dirname, "./stubs/expo-asset.ts") },
            { find: "expo-audio", replacement: path.resolve(import.meta.dirname, "./stubs/expo-audio.ts") },
            {
                find: "expo-constants",
                replacement: path.resolve(import.meta.dirname, "./stubs/expo-constants.ts"),
            },
            {
                find: "expo-image-picker",
                replacement: path.resolve(import.meta.dirname, "./stubs/expo-image-picker.ts"),
            },
            // @expo/vector-icons ships JSX in .js files that Vite 8 cannot parse。スタブは
            // パッケージ深部（glyphmaps / Fonts）を直接 import して実グリフを描画するが、
            // 文字列 alias はプレフィックス一致で @expo/vector-icons/build/... も巻き込んで
            // スタブ自身のパスへ書き換えてしまう（Failed to resolve import になる）。
            // @react-navigation/native と同じ完全一致 regex にする。サブパス import
            // （react-native-paper が使用）を先に並べる。
            {
                find: /^@expo\/vector-icons\/MaterialCommunityIcons$/,
                replacement: path.resolve(import.meta.dirname, "./stubs/vector-icons.tsx"),
            },
            {
                find: /^@expo\/vector-icons$/,
                replacement: path.resolve(import.meta.dirname, "./stubs/vector-icons.tsx"),
            },
        ],
    },
    define: {
        // react-native-web のモジュール評価時に __DEV__ が参照される
        __DEV__: "true",
        // expo-modules-core の Platform.js 等が module 評価時に process.env を読む。
        // アプリの EXPO_PUBLIC_*（.env.local、bun が自動読込）は個別キーで先に定義する
        // （vite の define は長いキーが先にマッチするため、process.env 全体の置換に負けない）。
        "process.env": "({})",
        ...Object.fromEntries(
            Object.keys(process.env)
                .filter((key) => key.startsWith("EXPO_PUBLIC_"))
                .map((key) => [`process.env.${key}`, JSON.stringify(process.env[key])]),
        ),
    },
    optimizeDeps: {
        // react/jsx-runtime は依存スキャンで自動発見されず（jsx-dev-runtime は発見される）、
        // raw CJS がそのまま配信されて "does not provide an export named 'jsx'" になる。
        // 明示的に include してプレバンドル（interop 付き）させる。
        include: ["react/jsx-runtime", "react/jsx-dev-runtime"],
        // Native-adjacent packages ship Flow source, JSX-in-js, or platform
        // variants that the rolldown optimizer chokes on. Leave them out so they
        // go through Vite's regular transform pipeline, where the aliases above
        // and the ".web.*" extension resolution apply.
        // NOTE: react-native-paper はここに含めない。paper を exclude すると内部の
        // nested CJS (react-native-paper/node_modules/color) が独立チャンク化され
        // default export interop が壊れてストーリーが描画できない（paper ごと
        // 1 チャンクにプレバンドルすれば color は正しくインライン化される。
        // vitest browser 側の実績と同一）。
        exclude: [
            "@react-native-community/datetimepicker",
            "react-native-svg",
            "expo-constants",
            "expo-modules-core",
            "expo-updates",
            "expo-font",
            "expo-asset",
            "expo-audio",
            "expo-network",
            "expo-keep-awake",
            "expo-localization",
            "expo-sharing",
            "expo-file-system",
            "expo-image-picker",
            // CJS の default export interop が rolldown optimizer で壊れる / TS ソース
            // を parse できないパッケージ（vite.config で解決）
            "invariant",
            "react-native-reanimated",
            "react-native-worklets",
        ],
    },
};