//#region Import Modules
import { act, renderHook } from "@testing-library/react-native";
import { describe, expect, it, vi } from "vitest";

import { ConnectionStates } from "../../sdk/AuroraConstants";
import { useMain } from "../useMain";

//#endregion

//#region Mocks
vi.mock("@react-navigation/native", () => ({
    useNavigation: () => ({ navigate: vi.fn() }),
}));

const { managerMock, useSessionTransferStoreMock } = vi.hoisted(() => {
    const managerMock = {
        isConnected: vi.fn(),
        getOSInfo: vi.fn(),
        getBatteryLevel: vi.fn(),
        getFirmwareUpdate: vi.fn(),
        isBatteryLow: vi.fn(),
        getUnsyncedSessions: vi.fn(),
        flashFirmware: vi.fn(),
        on: vi.fn(),
        off: vi.fn(),
    };
    const transferStoreMock = {
        unsyncedCount: 0,
        clearUnsyncedCount: vi.fn(),
        setUnsyncedCount: vi.fn(),
    };
    const useSessionTransferStoreMock = ((
        selector?: (state: typeof transferStoreMock) => unknown,
    ): unknown => (selector ? selector(transferStoreMock) : transferStoreMock)) as any;
    useSessionTransferStoreMock.getState = () => transferStoreMock;
    return { managerMock, transferStoreMock, useSessionTransferStoreMock };
});

vi.mock("../../managers", () => ({
    AuroraManagerEventList: {
        onConnectionChange: "onConnectionChange",
        onBatteryChange: "onBatteryChange",
    },
    AuroraManagerInstance: managerMock,
}));

vi.mock("../../clients", () => ({
    SessionRestClientInstance: { getAll: vi.fn() },
}));

vi.mock("../../store/sessionStore", () => ({
    useSessionStore: () => ({ cacheSessions: vi.fn(), cacheSessionDetails: vi.fn() }),
}));

vi.mock("../../store/sessionTransferStore", () => ({
    useSessionTransferStore: useSessionTransferStoreMock,
}));

vi.mock("../../components/molecules", () => ({
    ConfirmDialog: { show: vi.fn() },
    LoadingDialog: { show: vi.fn(), close: vi.fn() },
    SessionTransferDialog: { show: vi.fn() },
}));

vi.mock("../../components/molecules/AuroraInfoDialog", () => ({
    AuroraInfoDialog: { show: vi.fn() },
}));

vi.mock("../index", () => ({
    useSessionDetailListSelector: () => [],
    useSessionListSelector: () => [],
    useUserSelector: () => ({ id: "user-1" }),
}));
//#endregion

describe("useMain の接続状態初期化", () => {
    it("マウント時点で SDK が接続済みなら connect が CONNECTED で始まる", () => {
        managerMock.isConnected.mockReturnValue(true);
        managerMock.getOSInfo.mockReturnValue({ version: 1.0 } as any);
        managerMock.getBatteryLevel.mockReturnValue(80);

        const { result, unmount } = renderHook(() => useMain());

        expect(result.current.connect).toBe(ConnectionStates.CONNECTED);
        expect(result.current.batteryLevel).toBe(80);

        act(() => unmount());
    });

    it("未接続なら DISCONNECTED で始まる", () => {
        managerMock.isConnected.mockReturnValue(false);

        const { result, unmount } = renderHook(() => useMain());

        expect(result.current.connect).toBe(ConnectionStates.DISCONNECTED);
        expect(result.current.batteryLevel).toBe(0);

        act(() => unmount());
    });
});
