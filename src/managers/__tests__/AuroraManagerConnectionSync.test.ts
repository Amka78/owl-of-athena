//#region Import Modules
import { describe, expect, it } from "vitest";

import { AuroraInstance } from "../../sdk";
import { ConnectionStates } from "../../sdk/AuroraConstants";
import { AuroraEventList } from "../../sdk/AuroraEventList";
import { AuroraManager } from "../AuroraManagerCore";

//#endregion

describe("AuroraManager isConnected と SDK 接続状態の同期", () => {
    it("connect() の成否だけでなく SDK の状態イベントでも connected が更新される", () => {
        const manager = new AuroraManager();
        expect(manager.isConnected()).toBe(false);

        AuroraInstance.emit(AuroraEventList.bluetoothConnectionChange, ConnectionStates.IDLE);
        expect(manager.isConnected()).toBe(true);

        // 夜間の切断（自動再接続開始）で UI 側の接続表示も連動して外れる
        AuroraInstance.emit(
            AuroraEventList.bluetoothConnectionChange,
            ConnectionStates.DISCONNECTED,
        );
        expect(manager.isConnected()).toBe(false);

        // 自動再接続成功（IDLE）とコマンド実行中（BUSY）も接続状態として扱う
        AuroraInstance.emit(AuroraEventList.bluetoothConnectionChange, ConnectionStates.BUSY);
        expect(manager.isConnected()).toBe(true);
    });
});
