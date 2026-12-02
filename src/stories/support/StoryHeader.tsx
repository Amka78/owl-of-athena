//#region Import Modules
import type { FunctionComponent } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Colors, Fonts } from "../../constants";
import { useHeaderOptions } from "./header";
//#endregion

//#region Component
// ページが navigation.setOptions で指定したヘッダーを再現するバー。
// ナビゲータが headerShown=true かつ headerTitle を持つ mobile バリアントのみ描画する
// （配色・中央寄せは HomeNavigator / SettingNavigator / StackCommonScreenOptions 準拠）。
export const StoryHeader: FunctionComponent = () => {
    const { headerShown, headerTitle } = useHeaderOptions();
    if (!headerShown || headerTitle === undefined) return null;
    return (
        <View style={styles.header}>
            <Text numberOfLines={1} style={styles.title}>
                {headerTitle}
            </Text>
        </View>
    );
};
//#endregion

//#region Styles
const styles = StyleSheet.create({
    header: {
        alignItems: "center",
        backgroundColor: Colors.navy,
        height: 56,
        justifyContent: "center",
        paddingHorizontal: 16,
    },
    title: {
        color: Colors.cyan,
        fontFamily: Fonts.primarySemiBold,
        fontSize: 17,
        textAlign: "center",
    },
});
//#endregion
