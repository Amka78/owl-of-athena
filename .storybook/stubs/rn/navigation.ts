// Storybook dev 専用の @react-navigation/native スタブ。
// dev サーバでは story の vi.mock が no-op（vitest-stub.ts、テスト時のみ有効）のため、
// ページコンポーネント・フックが本物の useNavigation / useRoute を呼び、
// NavigationContainer 不在で "Couldn't find a navigation object" を throw する。
// 本物の API サーフェス全体（native-stack / drawer 等が core 経由で使う
// StackRouter / useNavigationBuilder 等）を再エクスポートし、フック系のみ no-op へ
// 差し替えて描画を成立させる（ESM ではローカルの明示 export が export * を上書きする）。
// 実ナビゲーション全体は（story の vi.mock 同様）story / addon-vitest 側が担うため、
// vitest.config.mts には本スタブを適用しない。
export * from "__rn_native_real__";

import { useEffect, useRef } from "react";

import { setHeaderOptions } from "../../../src/stories/support/header";

const noop = (): void => {};

const navigation = {
    navigate: noop,
    goBack: noop,
    dispatch: noop,
    // ページの useConvertibleHeader が headerTitle / headerShown を設定する。
    // native-stack の代わりに共有ストアへ書き込み、StoryHeader が描画する
    // （vitest では deviceSize の hooksMock が同じストアへ書き込む）。
    // headerLeft / headerRight / headerTitleStyle 等の他の options はストア対象外
    // （無視）。undefined を書くと直前のタイトルが消えるため、定義済みのみマージする。
    setOptions: (options: Record<string, unknown>): void => {
        const patch: { headerShown?: boolean; headerTitle?: string } = {};
        if (options.headerShown !== undefined) {
            patch.headerShown = options.headerShown as boolean;
        }
        if (typeof options.headerTitle === "string") {
            patch.headerTitle = options.headerTitle;
        }
        setHeaderOptions(patch);
    },
    setParams: noop,
    reset: noop,
    replace: noop,
    push: noop,
    pop: noop,
    popToTop: noop,
    removeListener: noop,
    addListener: () => noop,
    isFocused: () => true,
    canGoBack: () => false,
    getState: () => ({ index: 0, routes: [] }),
    getParent: () => undefined,
    getId: () => undefined,
};

export const useNavigation = (): typeof navigation => navigation;

const route = { key: "", name: "", params: {}, path: undefined };

export const useRoute = (): typeof route => route;

export const useIsFocused = (): boolean => true;

// src 配下では未使用（story の vi.mock 対象のみ）。マウント時に一度だけ実行する。
export const useFocusEffect = (callback: () => void | (() => void)): void => {
    const ref = useRef(callback);
    ref.current = callback;
    useEffect(() => ref.current(), []);
};

export const NavigationContainer = ({ children }: { children?: React.ReactNode }) => children;

export const createNavigationContainerRef = () => ({
    current: null,
    isReady: () => false,
    getRootState: () => undefined,
    getCurrentRoute: () => undefined,
});

export const DrawerActions = {
    toggleDrawer: () => ({ type: "DRAWER_TOGGLE", payload: undefined }),
    openDrawer: () => ({ type: "DRAWER_OPEN", payload: undefined }),
    closeDrawer: () => ({ type: "DRAWER_CLOSE", payload: undefined }),
    setDrawerStatus: () => ({ type: "DRAWER_SET_STATUS", payload: undefined }),
};
