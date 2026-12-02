/** @type { import('@storybook/react-vite').StorybookConfig } */
export default {
  stories: [
    "../src/**/*.stories.mdx",
    "../src/**/*.stories.@(js|jsx|ts|tsx)",
  ],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-vitest",
    // SB 9+ で core に統合された addon は storybook パッケージのサブパスで登録する
    // （独立パッケージ @storybook/addon-viewport は 9.x で配布終了）。
    "storybook/viewport",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {
      builder: {
        viteConfigPath: ".storybook/vite.config.ts",
      },
    },
  },
  docs: {
    autodocs: "tag",
  },
  // ページストーリーのサイドバーを「Pages / <端末サイズ> / <ページ名>」へ再構成する。
  // ストーリー個別の title 上書きは Storybook が効かせない（検証済み）ため、デフォルトの
  // CSF indexer が作るエントリ（title=Pages/<ページ>, name=<端末サイズ>）を
  // title=Pages/<端末サイズ>, name=<ページ名> へ書き換える。__id はデフォルトのまま
  // （= ページ固有の旧 title 由来 id。title を変えると generator 側 id とプレビュー側 id が
  // ズレるため変更しない）。
  // 注意: プレビュー側（processCSFFile）は index エントリの title から meta.id を再構成
  // して照合するため、title を共有カテゴリ（Pages/Mobile 等）に書き換えると id の一意性が
  // 失われる。これを補うのが配信モジュールへの parameters.__id 注入（= vite.config.ts の
  // pagesCsfIdInjector プラグイン）で、注入される __id はソースの meta.title（ページ固有）
  // 由来のため index 側の __id と一致する。注入が無いと MissingStoryFromCsfFileError
  // （Couldn't find story matching id）になる（この Storybook 10.6 の @storybook/csf-plugin は
  // __id を注入しないため自前プラグインで行う）。
  experimental_indexers: async (existingIndexers) => {
    const csfIndexer = existingIndexers[0];
    // entry.name は storyNameFromExport の表示名（"MobileLandscape" → "Mobile Landscape"）。
    const pageSizes = ["Mobile", "Mobile Landscape", "Tablet", "Tablet Landscape", "Desktop"];
    const pagesDeviceIndexer = {
      test: /\.stories\.(js|jsx|ts|tsx)$/,
      createIndex: async (fileName, options) => {
        const entries = await csfIndexer.createIndex(fileName, options);
        const pageTitle = /^Pages\/(?<page>[^/]+)$/;
        return entries.map((entry) => {
          const pageMatch = pageTitle.exec(entry.title ?? "");
          if (!pageMatch) return entry;
          const size = entry.name;
          if (!pageSizes.includes(size)) return entry;
          return {
            ...entry,
            title: `Pages/${size}`,
            name: pageMatch.groups.page,
          };
        });
      },
    };
    return [pagesDeviceIndexer, ...existingIndexers.slice(1)];
  },
};