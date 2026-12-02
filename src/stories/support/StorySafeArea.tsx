//#region Import Modules
import type React from "react";
import type { FunctionComponent } from "react";
import { View } from "react-native";

import type { DeviceKey } from "./deviceSize";

//#endregion

//#region Insets
// 実アプリの Container（SafeAreaProvider + SafeAreaView mode="margin"）が
// ステータスバー・ホームインジケータ分だけコンテンツを余白する効果の再現。
// pages は useSafeAreaInsets を使わない（Container / AudioDialog のみ）ため、
// 単純なパディングで足りる。値は実機相当（mobile: iPhone 縦、tablet: iPad、
// desktop: web は 0）。
const DEVICE_INSETS: Record<DeviceKey, { top: number; bottom: number }> = {
    // mobile は Small mobile（iPhone SE 相当）: ノッチ・ホームインジケータなし。
    mobile: { top: 20, bottom: 0 },
    mobileLandscape: { top: 0, bottom: 0 },
    tablet: { top: 24, bottom: 20 },
    tabletLandscape: { top: 24, bottom: 0 },
    desktop: { top: 0, bottom: 0 },
};
//#endregion

//#region Component
export const StorySafeArea: FunctionComponent<{
    device: DeviceKey;
    children: React.ReactNode;
}> = (props: { device: DeviceKey; children: React.ReactNode }) => {
    const insets = DEVICE_INSETS[props.device];
    return (
        <View
            style={{
                flex: 1,
                paddingBottom: insets.bottom,
                paddingTop: insets.top,
            }}
        >
            {props.children}
        </View>
    );
};
//#endregion
