//#region Import Modules
import type React from "react";
import type { FunctionComponent } from "react";
import { StyleSheet, Text, View } from "react-native";

// molecules バレル（index.ts）を import すると全 47 個の molecule がページ story の
// モジュールグラフへ波及し（svg 等）、dev UI・addon-vitest が "preparing" のまま
// 固まる（pageHeaders と同じ罠）。直接ファイルを import すること。
import { SessionsIconWithBadge } from "../../components/molecules/SessionsIconWithBadge";
import { AdminIcon, HomeIcon, ProfilesIcon, SettingsIcon } from "../../components/ui";
import { Colors, Fonts, Message, MessageKeys } from "../../constants";
import { ConnectionStates } from "../../sdk/AuroraConstants";
import { type ChromeSection, useChrome } from "./chrome";

//#endregion

//#region Types
type DrawerItemsProps = { color: string; size: number; badgeCount: number };

type DrawerItemDef = {
    section: ChromeSection;
    labelKey: string;
    render: (props: DrawerItemsProps) => React.ReactNode;
};
//#endregion

//#region Registry
// MainDrawerNavigator の screen 定義（drawerIcon / drawerLabel / Admin は roles 次第）を
// 文字列で再現する。ラベルは isDesktop（パネル常時表示）でのみ出すため、コンポーネント側で
// 分岐する。
const DRAWER_ITEMS: DrawerItemDef[] = [
    {
        section: "home",
        labelKey: MessageKeys.drawer_items_main,
        render: ({ color, size }) => <HomeIcon color={color} size={size} />,
    },
    {
        section: "profiles",
        labelKey: MessageKeys.drawer_items_profiles,
        render: ({ color, size }) => <ProfilesIcon color={color} size={size} />,
    },
    {
        section: "sessions",
        labelKey: MessageKeys.drawer_items_sessions,
        render: ({ color, size, badgeCount }) => (
            <SessionsIconWithBadge badgeCount={badgeCount} color={color} size={size} />
        ),
    },
    {
        section: "settings",
        labelKey: MessageKeys.drawer_items_account,
        render: ({ color, size }) => <SettingsIcon color={color} size={size} />,
    },
    {
        section: "admin",
        labelKey: MessageKeys.drawer_items_admin,
        render: ({ color, size }) => <AdminIcon color={color} size={size} />,
    },
];

const DRAWER_ITEM_SIZE = 28;
//#endregion

//#region Helpers
// 接続中のみ未同期バッジを出す（MainDrawerNavigator の unsyncedBadgeCount と同じ）
const badgeCountOf = (connect: ConnectionStates, unsyncedCount: number): number =>
    connect === ConnectionStates.CONNECTED ? unsyncedCount : 0;
//#endregion

//#region Component
// desktop（tablet 縦含む）で常時開いているドロワーパネル。実アプリの
// drawerStyle（backgroundColor: Colors.blue）+ アクティブ項目の
// activeBackgroundColor / activeTintColor を再現する。
export const StoryDrawerPanel: FunctionComponent = () => {
    const chrome = useChrome();
    const badgeCount = badgeCountOf(chrome.connect, chrome.unsyncedCount);
    const items =
        chrome.role === "admin"
            ? DRAWER_ITEMS
            : DRAWER_ITEMS.filter((item) => item.section !== "admin");
    return (
        <View style={styles.panel} testID="story-drawer-panel">
            {items.map((item) => {
                const active = chrome.section === item.section;
                const color = active ? Colors.cyan : Colors.white;
                return (
                    <View
                        key={item.section}
                        style={[styles.item, active ? styles.itemActive : undefined]}
                        testID={`drawer-item-${item.section}`}
                    >
                        {item.render({ color, size: DRAWER_ITEM_SIZE, badgeCount })}
                        <Text style={[styles.label, { color }]}>{Message.get(item.labelKey)}</Text>
                    </View>
                );
            })}
        </View>
    );
};

// mobile でドロワーを開いたときの 60px アイコンレール（drawerStyle width: 60）。
// 閉じている（drawerOpen=false）ときは何も描画しない。コンテンツの上に重なるため
// zIndex 1 にする（ボトムバー / ステータスバーよりは下のまま）。
export const StoryDrawerRail: FunctionComponent = () => {
    const chrome = useChrome();
    if (!chrome.drawerOpen) return null;
    const badgeCount = badgeCountOf(chrome.connect, chrome.unsyncedCount);
    const items =
        chrome.role === "admin"
            ? DRAWER_ITEMS
            : DRAWER_ITEMS.filter((item) => item.section !== "admin");
    return (
        <View style={styles.rail} testID="story-drawer-rail">
            {items.map((item) => {
                const active = chrome.section === item.section;
                return (
                    <View
                        key={item.section}
                        style={[styles.railItem, active ? styles.railItemActive : undefined]}
                        testID={`rail-item-${item.section}`}
                    >
                        {item.render({
                            color: active ? Colors.cyan : Colors.white,
                            size: DRAWER_ITEM_SIZE,
                            badgeCount,
                        })}
                    </View>
                );
            })}
        </View>
    );
};
//#endregion

//#region Styles
const styles = StyleSheet.create({
    panel: {
        backgroundColor: Colors.blue,
        paddingTop: 16,
        width: 280,
    },
    item: {
        alignItems: "center",
        flexDirection: "row",
        height: 56,
        paddingHorizontal: 16,
    },
    itemActive: {
        backgroundColor: Colors.navy_darker,
    },
    label: {
        fontFamily: Fonts.primarySemiBold,
        fontSize: 16,
        marginLeft: 12,
    },
    rail: {
        backgroundColor: Colors.blue,
        bottom: 0,
        left: 0,
        paddingTop: 16,
        position: "absolute",
        top: 0,
        width: 60,
        zIndex: 1,
    },
    railItem: {
        alignItems: "center",
        height: 56,
        justifyContent: "center",
    },
    railItemActive: {
        backgroundColor: Colors.navy_darker,
    },
});
//#endregion
