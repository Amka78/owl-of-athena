//#region Import Modules
import type { FunctionComponent } from "react";
import { StyleSheet, View } from "react-native";

import { FlatButton, InfoIcon } from "../../components/ui";
import { Colors, Message, MessageKeys } from "../../constants";
import { ConnectionStates } from "../../sdk/AuroraConstants";
import { useChrome } from "./chrome";
//#endregion

//#region Component
// MainScreenTemplate の statusBar（!isDesktop のときだけ画面下部に表示される
// Aurora 接続状態バー）を再現する。error があれば文言を優先表示する。
export const StoryStatusBar: FunctionComponent = () => {
    const chrome = useChrome();
    const isConnected = chrome.connect === ConnectionStates.CONNECTED;
    const connectionColor = isConnected ? Colors.aurora_connected : Colors.aurora_disconnected;
    const textColor = isConnected ? Colors.aurora_connected_text : Colors.aurora_disconnected_text;
    const label =
        chrome.error !== ""
            ? chrome.error
            : isConnected
              ? Message.get(MessageKeys.aurora_connected, [
                    chrome.currentFirmwareVersion,
                    chrome.batteryLevel.toString(),
                ])
              : Message.get(MessageKeys.aurora_disconnected);
    return (
        <View
            style={[styles.statusBar, { backgroundColor: connectionColor }]}
            testID="story-status-bar"
        >
            <View style={styles.labelArea}>
                <FlatButton
                    // FlatButton 共通の marginTop(16px) が残るとタブバーとの間に白い隙間が
                    // できる。ステータスバーはタブバーの直下に密着させるため 0 に上書きする
                    // （MainScreenTemplate と同じ）。
                    contentStyle={{
                        backgroundColor: connectionColor,
                        marginBottom: 0,
                        marginTop: 0,
                    }}
                    labelStyle={{ color: textColor }}
                >
                    {label}
                </FlatButton>
            </View>
            <InfoIcon
                color={textColor}
                size={28}
                style={styles.infoIcon}
                testID="story-status-info"
            />
        </View>
    );
};
//#endregion

//#region Styles
const styles = StyleSheet.create({
    statusBar: {
        alignItems: "center",
        flexDirection: "row",
    },
    labelArea: {
        flex: 1,
        justifyContent: "center",
    },
    infoIcon: {
        marginRight: 8,
    },
});
//#endregion
