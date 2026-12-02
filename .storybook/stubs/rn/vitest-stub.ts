// dev サーバ（storybook 本体）用の vitest no-op スタブ。
// ストーリーファイルは vi.mock(...) をモジュール初期化時に実行するが、dev サーバには
// テスト環境（vitest browser runner）が無く、pre-bundle された vitest チャンクが
// "customEqualityTesters is undefined" でクラッシュする。ここでは mock/fn を no-op に
// する（mock は vitest browser テスト時のみ有効で、その実行系は vitest.config.mts 側が担う）。
export const vi = {
    mock: (): void => void 0,
    fn: (impl?: unknown): (() => unknown) =>
        typeof impl === "function" ? (impl as () => unknown) : () => void 0,
    hoisted: <T>(value: T): T => value,
    mocked: <T>(value: T): T => value,
    resetAllMocks: (): void => void 0,
    restoreAllMocks: (): void => void 0,
    clearAllMocks: (): void => void 0,
    useFakeTimers: (): void => void 0,
};

export default { vi };