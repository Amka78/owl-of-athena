//#region Import Modules
import type { ChromeSection, PageFamily } from "./chrome";
//#endregion

//#region Registry
export type PageChromeSetup = {
    family: PageFamily;
    section: ChromeSection;
};

// ページ（画面コンポーネントの関数名）→ 実アプリでの所属ナビゲータとドロワー項目。
// ページコンポーネントを import しない（pageHeaders.ts と同じ理由。レジストリを
// 参照する全 story のモジュールグラフへページ依存が波及するのを避ける）。
// 対応は MainDrawerNavigator / 各 Navigator の構成に従う:
//   - HomeNavigator（ドロワー Home）: Home / Awake / Sleeping / Waking / Settings
//   - ProfileNavigator（ドロワー Profiles）: Profile 系 4 画面
//   - SessionNavigator（ドロワー Sessions）: Session 系 4 画面
//   - SettingNavigator（ドロワー Settings）: Account 系 / Console / About / Device
//   - AdminNavigator（ドロワー Admin）: Admin 系 7 画面
//   - UnauthenticatedNavigator: 未認証 6 画面（クロームなし）
//   - MainScreen: クロームを自身で内包（family: "app"）
const PAGE_CHROME: Readonly<Record<string, PageChromeSetup>> = {
    // HomeNavigator
    HomeScreen: { family: "main", section: "home" },
    AwakeScreen: { family: "main", section: "home" },
    SleepingScreen: { family: "main", section: "home" },
    WakingScreen: { family: "main", section: "home" },
    SettingsScreen: { family: "main", section: "home" },
    // ProfileNavigator
    ProfileListScreen: { family: "main", section: "profiles" },
    ProfileScreen: { family: "main", section: "profiles" },
    ProfilePreviewScreen: { family: "main", section: "profiles" },
    ProfileDesktopScreen: { family: "main", section: "profiles" },
    // SessionNavigator
    SessionListScreen: { family: "main", section: "sessions" },
    SessionScreen: { family: "main", section: "sessions" },
    SessionNoteScreen: { family: "main", section: "sessions" },
    SessionDesktopScreen: { family: "main", section: "sessions" },
    // SettingNavigator
    AccountScreen: { family: "main", section: "settings" },
    AccountEditScreen: { family: "main", section: "settings" },
    AccountMessagesScreen: { family: "main", section: "settings" },
    AccountRolesScreen: { family: "main", section: "settings" },
    ChangeEmailScreen: { family: "main", section: "settings" },
    ChangePasswordScreen: { family: "main", section: "settings" },
    ConsoleScreen: { family: "main", section: "settings" },
    // NOTE: AboutScreen は addon-vitest ハーネスで「実行順最後」に必ずハングする
    // （2026-12-01 実測。bare にしてクローム描画を外しても解消せず、モジュールグラフ
    // 起因）。dev UI では正常描画。原因調査は TODO。
    AboutScreen: { family: "main", section: "settings" },
    DeviceScreen: { family: "main", section: "settings" },
    // AdminNavigator
    AdminAppSettingsScreen: { family: "main", section: "admin" },
    AdminIssuesScreen: { family: "main", section: "admin" },
    AdminMenuScreen: { family: "main", section: "admin" },
    AdminMessagesScreen: { family: "main", section: "admin" },
    AdminOrdersScreen: { family: "main", section: "admin" },
    AdminSessionsScreen: { family: "main", section: "admin" },
    AdminUsersScreen: { family: "main", section: "admin" },
    // UnauthenticatedNavigator
    WelcomeScreen: { family: "unauth", section: "home" },
    LoginScreen: { family: "unauth", section: "home" },
    SignupScreen: { family: "unauth", section: "home" },
    ForgotPasswordScreen: { family: "unauth", section: "home" },
    ResetPasswordScreen: { family: "unauth", section: "home" },
    ConfirmEmailScreen: { family: "unauth", section: "home" },
    // クロームを自身で内包する画面
    MainScreen: { family: "app", section: "home" },
};

// 未登録ページのフォールバック（main / home 相当のクロームを付ける）
const FALLBACK: PageChromeSetup = { family: "main", section: "home" };

export const getPageChrome = (name: string): PageChromeSetup => PAGE_CHROME[name] ?? FALLBACK;
//#endregion
