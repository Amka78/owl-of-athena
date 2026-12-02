// Storybook dev 専用の useWindowDimensions 置き換え。
// dev サーバでは story の vi.mock が no-op（vitest 実行時のみ有効）のため、
// ページ内の本物の hook が react-native-web のウィンドウサイズ（iframe 600×760 等）を
// 返し、実寸フレーム（375×800 等）を横にはみ出す表示崩れになる
// （TextBox の幅 = dimens.width-96、Welcome の isLargeWidth 分岐などが 600 基準になる）。
// ここでは pages ストーリーのみ deviceSize の端末サイズを返し、それ以外は
// 実フックと同一の計算（react-native-web + フラグ導出）で従来どおり振る舞う。
// vitest（.storybook/vitest.config.mts）には本スタブを適用しない。

//#region Import Modules
import { useWindowDimensions as useDimensions } from "react-native-web";

import { Dimens } from "../../../src/constants";
import type { Dimensions } from "../../../src/hooks/useWindowDimensions";
import { getDimens } from "../../../src/stories/support/deviceSize";
//#endregion

//#region Helpers
// iframe の URL は `iframe.html?id=pages-*&viewMode=story` になる。
const isPagesStory = (): boolean => {
    if (typeof window === "undefined") return false;
    try {
        const id = new URLSearchParams(window.location.search).get("id") ?? "";
        return id.startsWith("pages-");
    } catch {
        return false;
    }
};
//#endregion

//#region Hooks
export const useWindowDimensions = (): Dimensions => {
    if (isPagesStory()) {
        return getDimens();
    }
    const dimension = useDimensions();

    // 実フック（src/hooks/useWindowDimensions.ts）と同じ式。
    // タブレット縦は isHorizontal でないためデスクトップ扱いにしない。
    const isVertical = dimension.width < dimension.height;
    const isHorizontal = !isVertical;
    const isDesktop =
        dimension.height >= Dimens.inner_screen_max_height &&
        dimension.width >= Dimens.inner_screen_max_width &&
        isHorizontal;
    const isSmallHeight = dimension.height <= Dimens.small_height;
    const isLargeWidth = dimension.width > Dimens.button_max_width * 2;

    return {
        ...dimension,
        isDesktop,
        isLargeWidth,
        isSmallHeight,
        isVertical,
        isHorizontal,
    };
};
//#endregion