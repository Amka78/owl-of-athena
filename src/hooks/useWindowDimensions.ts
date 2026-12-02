//#region Import Modules
import { useWindowDimensions as useDimensions } from "react-native";

import { Dimens } from "../constants";
//#endregion

//#region Types
export type Dimensions = {
    fontScale: number;
    scale: number;
    height: number;
    width: number;
    isDesktop: boolean;
    isLargeWidth: boolean;
    isSmallHeight: boolean;
    isVertical: boolean;
    isHorizontal: boolean;
};
//#region Hooks
export const useWindowDimensions = (): Dimensions => {
    const dimension = useDimensions();

    // isDesktop は PC とタブレット横（1024×768 等）のみに出す。タブレット縦
    // （768×1024 等）は両辺 650 以上でも isHorizontal でないためモバイルデザインに
    // なる（タッチ操作前提。ProfileDesktopScreen / SessionDesktopScreen の
    // isHorizontal 出し分けと同じ根拠）。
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
