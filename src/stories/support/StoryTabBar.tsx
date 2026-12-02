//#region Import Modules
import type { FunctionComponent } from "react";
import { StyleSheet, View } from "react-native";

// molecules バレル（index.ts）は全 molecule が波及するため使わない
// （StoryDrawer.tsx のコメント参照）。直接ファイルを import する。
import { SessionsIconWithBadge } from "../../components/molecules/SessionsIconWithBadge";
import { HomeIcon, ProfilesIcon, SettingsIcon } from "../../components/ui";
import { Colors } from "../../constants";
import { ConnectionStates } from "../../sdk/AuroraConstants";
import { useChrome } from "./chrome";
//#endregion

//#region Component
// MainScreenTemplate の bottomTabBar（isVertical のときのみ表示される自作タブバー）を再現する。
// 選択中は cyan、それ以外は white。Admin セクションのときはどのタブも選択状態にしない
// （実アプリの bottomTabBar は選択状態をタブ押下でのみ変え、ドロワー経由の遷移では変わらない）。
export const StoryTabBar: FunctionComponent = () => {
    const chrome = useChrome();
    const badgeCount = chrome.connect === ConnectionStates.CONNECTED ? chrome.unsyncedCount : 0;
    return (
        <View style={styles.tabBar} testID="story-tab-bar">
            <HomeIcon
                color={chrome.section === "home" ? Colors.cyan : Colors.white}
                testID="story-tab-home"
            />
            <ProfilesIcon
                color={chrome.section === "profiles" ? Colors.cyan : Colors.white}
                testID="story-tab-profiles"
            />
            <SessionsIconWithBadge
                badgeCount={badgeCount}
                color={chrome.section === "sessions" ? Colors.cyan : Colors.white}
                testID="story-tab-sessions"
            />
            <SettingsIcon
                color={chrome.section === "settings" ? Colors.cyan : Colors.white}
                testID="story-tab-settings"
            />
        </View>
    );
};
//#endregion

//#region Styles
const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: Colors.navy,
        borderTopColor: Colors.white,
        borderTopWidth: 1,
        flexDirection: "row",
        justifyContent: "space-evenly",
    },
});
//#endregion
