//#region Import Modules
// 仮想端末（VirtualAuroraBluetooth）で SDK を検証するため、Aurora.ts の import 前に環境変数を立てる。
// 実機 BLE（ble-plx / noble）はテスト環境では扱えない。
process.env.EXPO_PUBLIC_VIRTUAL_AURORA = "1";

import { describe, expect, it } from "vitest";

import { Aurora } from "../Aurora";

//#endregion

const createAurora = (): Aurora => new Aurora();

describe("Aurora.connectBluetooth の既に接続済み時の扱い", () => {
    it("未接続からの初回接続は os-info 付きで成功する", async () => {
        const aurora = createAurora();

        const info = await aurora.connectBluetooth(5000);

        expect(info).toBeTruthy();
        expect(info!.version).toBeGreaterThan(0);
    });

    it("接続済みの状態で再度 connectBluetooth してもエラーにせず接続成功を返す", async () => {
        const aurora = createAurora();
        const first = await aurora.connectBluetooth(5000);

        // 従来はここで "Already connected over bluetooth." として reject していた
        const second = await aurora.connectBluetooth(5000);

        expect(second).toBeTruthy();
        expect(second!.version).toBe(first!.version);
    });

    it("切断後に再接続してもエラーなく接続できる", async () => {
        const aurora = createAurora();
        await aurora.connectBluetooth(5000);
        await aurora.disconnectBluetooth();

        const again = await aurora.connectBluetooth(5000);

        expect(again).toBeTruthy();
    });
});
