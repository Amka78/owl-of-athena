//#region Import Modules
import { useSyncExternalStore } from "react";

import { ConnectionStates } from "../../sdk/AuroraConstants";
//#endregion

//#region Types
export type ChromeSection = "home" | "profiles" | "sessions" | "settings" | "admin";

// ページが属する実アプリのナビゲータ系統。
//   - main: MainDrawerNavigator 配下（ドロワー / ボトムバー / ステータスバーを再現）
//   - unauth: InitialNavigator の UnauthenticatedNavigator 配下（スタックヘッダーのみ）
//   - app: クロームを自身で内包する画面（MainScreen）
export type PageFamily = "main" | "unauth" | "app";
//#endregion

//#region Store
export type ChromeState = {
    family: PageFamily;
    section: ChromeSection;
    // ドロワーに Admin 項目を表示するか（実アプリはユーザー roles が admin のときのみ）。
    // ページが admin セクションのときは renderAt が自動で "admin" にする。
    role: "user" | "admin";
    // mobile でドロワーを開いた状態にするか（60px アイコンレール表示）。見た目確認用の上書き。
    drawerOpen: boolean;
    connect: ConnectionStates;
    batteryLevel: number;
    currentFirmwareVersion: string;
    error: string;
    unsyncedCount: number;
};

// 実アプリのクローム（ドロワー / ボトムバー / ステータスバー / ドロワーヘッダー）を
// pages ストーリーで再現するための共有ストア。header.ts と同じ useSyncExternalStore
// パターンで、renderAt がストーリー切替時のみ書き込む（毎レンダーで書き込むと
// 通知→再描画ループになる）。
export const DEFAULT_CHROME: ChromeState = {
    family: "main",
    section: "home",
    role: "user",
    drawerOpen: false,
    connect: ConnectionStates.DISCONNECTED,
    batteryLevel: 85,
    currentFirmwareVersion: "1.0.0",
    error: "",
    unsyncedCount: 0,
};

let state: ChromeState = DEFAULT_CHROME;
const listeners = new Set<() => void>();

const emit = (): void => {
    for (const listener of listeners) {
        listener();
    }
};

export const setChrome = (patch: Partial<ChromeState>): void => {
    state = { ...state, ...patch };
    emit();
};

// ストーリー切替時に前のストーリーのクロームが残らないよう renderAt が呼ぶ。
// DEFAULT_CHROME は安定参照のため、再レンダーで呼んでも通知・再描画ループにはならない。
export const resetChrome = (): void => {
    if (state !== DEFAULT_CHROME) {
        state = DEFAULT_CHROME;
        emit();
    }
};
//#endregion

//#region Hooks
export const useChrome = (): ChromeState =>
    useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        () => state,
    );
//#endregion
