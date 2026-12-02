//#region Import Modules
import { useSyncExternalStore } from "react";
//#endregion

//#region Types
export type HeaderOptionsState = {
    headerShown?: boolean;
    headerTitle?: string;
};
//#endregion

//#region Store
// pages ストーリーでネイティブスタックのヘッダーを再現するための共有ストア。
// 実アプリでは各ページが useConvertibleHeader → navigation.setOptions で
// headerShown / headerTitle を設定し、native-stack がヘッダーバーを描画する。
// ストーリーでは画面コンポーネント単体を描画するため、以下が書き込む:
//   - dev UI: stubs/rn/navigation.ts の setOptions（vi.mock が no-op のため本物の
//     useConvertibleHeader が通る）
//   - vitest: deviceSize の hooksMock が差し替えた useConvertibleHeader
const EMPTY: HeaderOptionsState = {};
let state: HeaderOptionsState = EMPTY;
const listeners = new Set<() => void>();

const emit = (): void => {
    for (const listener of listeners) {
        listener();
    }
};

export const setHeaderOptions = (patch: HeaderOptionsState): void => {
    state = { ...state, ...patch };
    emit();
};

// ストーリー切替時に前のストーリーのヘッダーが残らないよう renderAt が
// レンダー先頭で呼ぶ。EMPTY は安定参照のため、再レンダーで呼んでも
// 通知・再描画ループにはならない。
export const resetHeaderOptions = (): void => {
    if (state !== EMPTY) {
        state = EMPTY;
        emit();
    }
};
//#endregion

//#region Hooks
export const useHeaderOptions = (): HeaderOptionsState =>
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
