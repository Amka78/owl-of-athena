//#region Import Modules
import type { FunctionComponent } from "react";
import { StyleSheet, View } from "react-native";

import { BatteryIcon, BluetoothIcon, LogoutIcon, MenuIcon } from "../../components/ui";
import { Colors } from "../../constants";
import { ConnectionStates } from "../../sdk/AuroraConstants";
import { useChrome } from "./chrome";
//#endregion

//#region Component
// desktop（tablet 縦含む）でネイティブスタックの代わりに表示される
// MainDrawerNavigator のヘッダー（メニュー / バッテリー / BLE / ログアウト）を再現する。
// 見た目のみの再現のため、各アイコンの onPress は配線しない。
export const StoryDrawerHeader: FunctionComponent = () => {
    const chrome = useChrome();
    return (
        <View style={styles.header} testID="story-drawer-header">
            <MenuIcon
                color={chrome.drawerOpen ? Colors.cyan : Colors.white}
                testID="story-drawer-menu"
            />
            <View style={styles.spacer} />
            {chrome.connect === ConnectionStates.CONNECTED && (
                <BatteryIcon
                    batteryLevel={chrome.batteryLevel}
                    isUSBConnected={false}
                    style={styles.iconSpacing}
                    testID="story-drawer-battery"
                />
            )}
            <BluetoothIcon
                connectionStates={chrome.connect}
                style={styles.iconSpacing}
                testID="story-drawer-bluetooth"
            />
            <LogoutIcon
                color={Colors.white}
                style={styles.iconSpacing}
                testID="story-drawer-logout"
            />
        </View>
    );
};
//#endregion

//#region Styles
const styles = StyleSheet.create({
    header: {
        alignItems: "center",
        backgroundColor: Colors.blue,
        flexDirection: "row",
        height: 56,
        paddingLeft: 16,
    },
    spacer: {
        flex: 1,
    },
    iconSpacing: {
        marginRight: 10,
    },
});
//#endregion
