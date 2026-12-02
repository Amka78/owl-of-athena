//#region Import Modules
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useRef, useState } from "react";

import { SessionRestClientInstance } from "../clients";
import { ConfirmDialog, LoadingDialog, SessionTransferDialog } from "../components/molecules";
import { AuroraInfoDialog } from "../components/molecules/AuroraInfoDialog";
import { Message, MessageKeys } from "../constants";
import type { SessionSyncResult } from "../managers";
import { AuroraManagerEventList, AuroraManagerInstance } from "../managers";
import { ConnectionStates } from "../sdk";
import type { AuroraOSInfo, AuroraSession, AuroraSessionDetail } from "../sdk/models";
import { versionToString } from "../sdk/util";
import { buildFirmwareUpdateMessage } from "../services/FirmwareService";
import { onConnectionChange } from "../services/MainService";
import { useSessionStore } from "../store/sessionStore";
import { useSessionTransferStore } from "../store/sessionTransferStore";
import { type FirmwareUpdate, type FirmwareUpdatePhase, GuestUser } from "../types";
import { useSessionDetailListSelector, useSessionListSelector, useUserSelector } from "./";

//#endregion

//#region Functions
const firmwareComponentLabel = (component: FirmwareUpdate["component"]): string => {
    switch (component) {
        case "bootloader":
            return Message.get(MessageKeys.firmware_component_bootloader);
        case "ble":
            return Message.get(MessageKeys.firmware_component_ble);
        default:
            return Message.get(MessageKeys.firmware_component_app);
    }
};
//#endregion

//#region Hooks
export const useMain = (): {
    connect: ConnectionStates;
    onConnectionStatesPress: () => Promise<string>;
    onHomePress: () => void;
    onProfilesPress: () => void;
    onSessionsPress: () => void;
    onSettingsPress: () => void;
    onDeviceInfoPress: () => void;
    onDevicePress: () => void;
    batteryLevel: number;
    currentFirmwareVersion: string;
    error: string;
    unsyncedCount: number;
} => {
    const { cacheSessions, cacheSessionDetails } = useSessionStore();
    const sessionList = useSessionListSelector();
    const sessionDetailList = useSessionDetailListSelector();
    const userInfo = useUserSelector();
    const unsyncedCount = useSessionTransferStore((state) => state.unsyncedCount);
    const [connect, setConnect] = useState<ConnectionStates>(() =>
        // マウント時点で SDK が接続済みなら初期表示から接続状態にする。
        // 初期値を DISCONNECTED 固定にすると、接続済みのまま Main が再マウントされた
        // （例: 就寝セッション後に戻る・アプリ再表示）ときに「切断」表示のままになる。
        AuroraManagerInstance.isConnected()
            ? ConnectionStates.CONNECTED
            : ConnectionStates.DISCONNECTED,
    );
    const [batteryLevel, setBatteryLevel] = useState<number>(0);
    const [error, setError] = useState<string>("");
    const firmwareVersion = useRef<string>("");
    const osInfoRef = useRef<AuroraOSInfo | undefined>(undefined);
    const userId = userInfo?.id;
    const { navigate } = useNavigation<any>();
    const connectRef = useRef(connect);
    connectRef.current = connect;
    const onConnectionChangeEventHandler = useRef((connectionState: ConnectionStates): void => {
        console.debug("Called onConnectionChangeHandler");
        onConnectionChange(connectionState, connectRef.current, (state: ConnectionStates) => {
            setConnect(state);
            if (state !== ConnectionStates.CONNECTED) {
                useSessionTransferStore.getState().clearUnsyncedCount();
            }
        });
    });
    const onBatteryLevelChangeEventHandler = useRef((batteryLevel: number): void => {
        setBatteryLevel(batteryLevel);
    });

    useEffect(() => {
        // マウント時点で既に接続済み（就寝セッション後の復帰・アプリ再表示など）なら
        // イベントが届く前から実接続を表示へ反映する。購読はマウント中ずっと行い、
        // 接続・切断（夜間の自動再接続含む）のたびに表示を追従させる。
        if (AuroraManagerInstance.isConnected()) {
            setConnect(ConnectionStates.CONNECTED);
            const osInfo = AuroraManagerInstance.getOSInfo();
            if (osInfo) {
                firmwareVersion.current = osInfo.version.toString();
                osInfoRef.current = osInfo;
            }
            setBatteryLevel(AuroraManagerInstance.getBatteryLevel());
        }

        AuroraManagerInstance.on(
            AuroraManagerEventList.onConnectionChange,
            onConnectionChangeEventHandler.current,
        );
        AuroraManagerInstance.on(
            AuroraManagerEventList.onBatteryChange,
            onBatteryLevelChangeEventHandler.current,
        );

        return () => {
            AuroraManagerInstance.off(
                AuroraManagerEventList.onConnectionChange,
                onConnectionChangeEventHandler.current,
            );
            AuroraManagerInstance.off(
                AuroraManagerEventList.onBatteryChange,
                onBatteryLevelChangeEventHandler.current,
            );
        };
    }, []);

    useEffect(() => {
        let unmounted = false;
        const f = async (): Promise<void> => {
            if (!unmounted && userId !== undefined) {
                if (sessionList.length <= 0 && userId !== GuestUser) {
                    const remoteSessionList = await SessionRestClientInstance.getAll(userId);
                    cacheSessions(remoteSessionList);
                }
            }
        };
        f();

        const cleanup = (): void => {
            unmounted = true;
        };
        return cleanup;
    }, [cacheSessions, sessionList.length, userId]);

    const installFirmware = useCallback(async (update: FirmwareUpdate): Promise<void> => {
        const componentLabel = firmwareComponentLabel(update.component);
        const phaseTitle = (phase: FirmwareUpdatePhase): string => {
            const key =
                phase === "downloading"
                    ? MessageKeys.firmware_update_downloading_with_component
                    : phase === "uploading"
                      ? MessageKeys.firmware_update_uploading_with_component
                      : phase === "verifying"
                        ? MessageKeys.firmware_update_verifying_with_component
                        : MessageKeys.firmware_update_flashing_with_component;
            return Message.get(key, [componentLabel]);
        };
        LoadingDialog.show({ dialogTitle: phaseTitle("downloading"), auroraCommLog: true });

        let resultMessage: string;
        try {
            const info = await AuroraManagerInstance.flashFirmware(
                update,
                (phase) => {
                    LoadingDialog.show({ dialogTitle: phaseTitle(phase), auroraCommLog: true });
                },
                (progress) => {
                    const ratio =
                        progress.total !== undefined && progress.total > 0
                            ? progress.loaded / progress.total
                            : undefined;
                    LoadingDialog.show({
                        dialogTitle: phaseTitle("downloading"),
                        progress: ratio,
                        auroraCommLog: true,
                    });
                },
            );
            firmwareVersion.current = info.version.toString();
            osInfoRef.current = info;
            setBatteryLevel(info.batteryLevel);
            resultMessage = Message.get(MessageKeys.firmware_update_success_with_component, [
                componentLabel,
                versionToString(update.version),
            ]);
        } catch (e) {
            console.error("[useMain] firmware update failed:", e);
            resultMessage = `${Message.get(MessageKeys.firmware_update_failed_with_component, [
                componentLabel,
                String(e),
            ])}\n\n${Message.get(MessageKeys.firmware_update_failed_hint)}`;
        } finally {
            LoadingDialog.close();
        }

        ConfirmDialog.show({
            title: Message.get(MessageKeys.firmware_update_title),
            message: resultMessage,
            isCancelable: false,
        });
    }, []);

    const promptFirmwareUpdate = useCallback(async (): Promise<void> => {
        if (!AuroraManagerInstance.isConnected()) return;

        let update: FirmwareUpdate | undefined;
        try {
            update = await AuroraManagerInstance.getFirmwareUpdate();
        } catch (e) {
            console.error("[useMain] failed to check the firmware version:", e);
            return;
        }
        if (update === undefined) return;

        // 電池が少ない状態で書き込むと端末が復帰できなくなる可能性がある
        if (AuroraManagerInstance.isBatteryLow()) {
            ConfirmDialog.show({
                title: Message.get(MessageKeys.firmware_update_title),
                message: Message.get(MessageKeys.firmware_update_battery_low),
                isCancelable: true,
            });
            return;
        }

        let unsyncedCount = 0;
        try {
            unsyncedCount = (await AuroraManagerInstance.getUnsyncedSessions()).length;
            useSessionTransferStore.getState().setUnsyncedCount(unsyncedCount);
        } catch (e) {
            // 取得できなくても更新自体は提示する
            console.debug("[useMain] failed to check unsynced sessions:", e);
        }

        const componentLabel = firmwareComponentLabel(update.component);
        const message = buildFirmwareUpdateMessage({
            baseMessage: Message.get(MessageKeys.firmware_update_message_with_component, [
                componentLabel,
                versionToString(update.version),
            ]),
            notes: update.notes,
            unsyncedCount,
        });

        ConfirmDialog.show({
            title: Message.get(MessageKeys.firmware_update_title),
            message,
            isCancelable: true,
            onConfirm: () => {
                void installFirmware(update);
            },
        });
    }, [installFirmware]);

    const onConnectionStatesPress = useCallback(async (): Promise<string> => {
        console.debug("Start configuring aurora.");

        let error = "";
        let transferDialogShown = false;
        try {
            LoadingDialog.show({
                dialogTitle: Message.get(MessageKeys.home_go_to_sleep_loading_message),
                auroraCommLog: true,
            });

            setError("");
            transferDialogShown = await executeConfiguring(
                connect === ConnectionStates.CONNECTED
                    ? ConnectionStates.DISCONNECTING
                    : ConnectionStates.CONNECTING,
                userInfo?.id === GuestUser,
                (session: [Array<AuroraSession>, Array<AuroraSessionDetail>]) => {
                    sessionList.unshift(...session[0]);
                    sessionDetailList.unshift(...session[1]);

                    cacheSessions(sessionList);
                    cacheSessionDetails(sessionDetailList);
                },
                (osInfo: AuroraOSInfo) => {
                    setConnect(ConnectionStates.CONNECTED);
                    console.debug(`AuroraOSInfo:${osInfo}`);
                    firmwareVersion.current = osInfo.version.toString();
                    osInfoRef.current = osInfo;
                    setBatteryLevel(osInfo.batteryLevel);
                },
                () => {
                    setConnect(ConnectionStates.DISCONNECTED);
                },
                () => {
                    void promptFirmwareUpdate();
                },
            );
        } catch (e) {
            // SDK の接続失敗は文字列で reject される（例: "Timeout waiting for bluetooth connection."）。
            // Error 型を仮定して .message を読むと undefined になり、ステータスバーが空欄になるため文字列をそのまま表示する。
            const message = typeof e === "string" ? e : e instanceof Error ? e.message : String(e);
            setError(message);
            error = message;
            console.error(e);
        } finally {
            LoadingDialog.close();
        }

        // 接続できたときだけファームウェアの更新を確認する。
        // 転送ダイアログを出した場合は、閉じたあとに未転送件数を数え直して確認する。
        if (error === "" && connect !== ConnectionStates.CONNECTED && !transferDialogShown) {
            void promptFirmwareUpdate();
        }

        return error;
    }, [
        cacheSessionDetails,
        cacheSessions,
        connect,
        promptFirmwareUpdate,
        sessionDetailList,
        sessionList,
        userInfo?.id,
    ]);

    // タブバーは Drawer の外側（Stack 直下の MainScreen）に描画されるため、
    // navigate("Home") ではアクションは親へしか伝播せず Drawer に届かない。
    // Stack のルート "Main" を指定し、ネストした { screen } パラメータで Drawer 側へ遷移させる。
    const onHomePress = useCallback(() => {
        navigate("Main", { screen: "Home" });
    }, [navigate]);

    const onProfilesPress = useCallback(() => {
        navigate("Main", { screen: "Profiles" });
    }, [navigate]);

    const onSessionsPress = useCallback(() => {
        navigate("Main", { screen: "Sessions" });
    }, [navigate]);

    const onSettingsPress = useCallback(() => {
        navigate("Main", { screen: "Settings" });
    }, [navigate]);

    const onDeviceInfoPress = useCallback(() => {
        if (osInfoRef.current) {
            AuroraInfoDialog.show({ osInfo: osInfoRef.current });
        }
    }, []);

    // ステータスバーのデバイスボタン → Settings スタックの Device 画面を開く。
    const onDevicePress = useCallback(() => {
        navigate("Main", { screen: "Settings", params: { screen: "Device" } });
    }, [navigate]);

    const currentFirmwareVersion = firmwareVersion.current;
    return {
        connect,
        onConnectionStatesPress,
        onHomePress,
        onProfilesPress,
        onSessionsPress,
        onSettingsPress,
        onDeviceInfoPress,
        onDevicePress,
        batteryLevel,
        currentFirmwareVersion,
        error,
        unsyncedCount,
    };
};
//#endregion

//#region Function
async function executeConfiguring(
    connectStatus: ConnectionStates,
    isGuest: boolean,
    pushedSessionCallback: (session: [Array<AuroraSession>, Array<AuroraSessionDetail>]) => void,
    connectedCallback: (osInfo: AuroraOSInfo) => void,
    disconnectedCallback: () => void,
    onTransferDialogClose: () => void,
): Promise<boolean> {
    let result: AuroraOSInfo | void;
    let transferDialogShown = false;

    try {
        if (connectStatus === ConnectionStates.CONNECTING) {
            result = (await AuroraManagerInstance.connect()) as AuroraOSInfo;
            connectedCallback(result);

            if (result.batteryLevel < 25) {
                ConfirmDialog.show({
                    title: Message.get(MessageKeys.aurora_low_battery_dialog_title),
                    message: Message.get(MessageKeys.aurora_low_battery_dialog_message, [
                        result.batteryLevel.toLocaleString(),
                    ]),
                    isCancelable: false,
                });
            } else {
                console.debug("Sart getUnsycedSessions.");
                const unsyncedSessions = await AuroraManagerInstance.getUnsyncedSessions();
                console.debug("Completed getUnsyncedSessions:", unsyncedSessions);
                useSessionTransferStore.getState().setUnsyncedCount(unsyncedSessions.length);

                if (unsyncedSessions.length > 0 && AuroraManagerInstance.isConfiguring()) {
                    transferDialogShown = true;
                    SessionTransferDialog.show({
                        unsyncedCount: unsyncedSessions.length,
                        onClose: onTransferDialogClose,
                        onConfirm: async () => {
                            LoadingDialog.show({
                                dialogTitle: Message.get(MessageKeys.session_transfer_syncing),
                                auroraCommLog: true,
                            });
                            try {
                                // iOS 版と同じく、確認後に未同期セッションを全件一括で同期する。
                                // 空セッションは端末から削除され、成功分は端末側でリネームされる。
                                const result = await AuroraManagerInstance.pushSessions(
                                    unsyncedSessions,
                                    isGuest,
                                );
                                useSessionTransferStore
                                    .getState()
                                    .setUnsyncedCount(
                                        Math.max(0, unsyncedSessions.length - result.syncedCount),
                                    );
                                pushedSessionCallback([result.sessions, result.sessionDetails]);
                                showSyncResult(result);
                            } catch (e) {
                                // 同期全体が中断された（読み取り失敗等）場合も、必ず結果を
                                // 表示して終了させる。catch が無いと何も出ずに終わらないように見える。
                                const message =
                                    typeof e === "string"
                                        ? e
                                        : e instanceof Error
                                          ? e.message
                                          : String(e);
                                ConfirmDialog.show({
                                    title: Message.get(MessageKeys.session_transfer_title),
                                    message: Message.get(MessageKeys.session_transfer_error, [
                                        message,
                                    ]),
                                    isCancelable: false,
                                });
                            } finally {
                                LoadingDialog.close();
                            }
                        },
                    });
                }
            }
        } else {
            result = await AuroraManagerInstance.disconnect();

            useSessionTransferStore.getState().clearUnsyncedCount();
            disconnectedCallback();
        }
        console.debug("Succeed configuring aurora.", result);
    } catch (e) {
        console.error(e);
        throw e;
    }

    return transferDialogShown;
}

/** iOS 版と同じ 3 パターン（全成功 / 一部失敗 / 全失敗）で同期結果を表示する。 */
function showSyncResult(result: SessionSyncResult): void {
    const { syncedCount, failedCount, removedEmptyCount } = result;
    const successCount = syncedCount + removedEmptyCount;
    const title = Message.get(MessageKeys.session_transfer_title);

    let message: string;
    if (failedCount === 0) {
        message = Message.get(MessageKeys.session_transfer_complete, [String(successCount)]);
    } else if (successCount > 0) {
        message = Message.get(MessageKeys.session_transfer_sync_mixed, [
            String(successCount),
            String(failedCount),
        ]);
    } else {
        message = Message.get(MessageKeys.session_transfer_sync_failed, [String(failedCount)]);
    }

    ConfirmDialog.show({ title, message, isCancelable: false });
}
//#endregion
