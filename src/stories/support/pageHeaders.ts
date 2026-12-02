//#region Import Modules
import { Message, MessageKeys } from "../../constants";
//#endregion

//#region Registry
// ナビゲータの静的 options（SettingNavigator / AdminNavigator / ProfileNavigator /
// SessionNavigator の headerTitle）でヘッダーを定義しているページのモバイル用タイトル。
// ページコンポーネントを import しない（レジストリを参照する全ての story のモジュール
// グラフに、チャート等が使う react-native-svg などが巻き込まれて dev UI が壊れるため）。
// キーは画面コンポーネントの関数名（renderAt が Screen.name で引く）。
// useConvertibleHeader でヘッダーを設定するページは含めない（ページ自身が
// navigation.setOptions を呼ぶため、ここで上書きしてはならない）。
export const staticPageHeaderTitles: Readonly<Record<string, string>> = {
    AccountMessagesScreen: Message.get(MessageKeys.account_messages_title),
    AccountRolesScreen: Message.get(MessageKeys.account_roles_title),
    AdminAppSettingsScreen: Message.get(MessageKeys.admin_app_settings_title),
    AdminIssuesScreen: Message.get(MessageKeys.admin_issues_title),
    AdminMenuScreen: Message.get(MessageKeys.admin_title),
    AdminMessagesScreen: Message.get(MessageKeys.admin_messages_title),
    AdminOrdersScreen: Message.get(MessageKeys.admin_orders_title),
    AdminSessionsScreen: Message.get(MessageKeys.admin_sessions_title),
    AdminUsersScreen: Message.get(MessageKeys.admin_users_title),
    ConsoleScreen: Message.get(MessageKeys.console_title),
    DeviceScreen: Message.get(MessageKeys.device_screen_title),
    ProfileListScreen: Message.get(MessageKeys.choose, [MessageKeys.profile]),
    SessionListScreen: Message.get(MessageKeys.choose, [MessageKeys.session]),
};
//#endregion
