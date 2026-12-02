import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { vi } from "vitest";
import { SettingsScreen } from "../../components/pages/SettingsScreen";
import { Theme } from "../../constants";
import { renderAt } from "../support/deviceSize";

// vi.mock ファクトリはファイル先頭へホイストされるため、関数宣言で定義する
// （const/let 参照は TDZ エラーになる）。
function mockUseSetting() {
    return {
        inlineTimePickerOnChangeTime: vi.fn(),
        datePickerState: { hours: 7, minutes: 30 },
        smartAlarmAudio: { name: "birds" },
        smartAlarmAudioMenuOnPress: vi.fn(),
        profiles: [],
        profileState: { profileId: "default", profileTitle: "Default Profile" },
        profileMenuOnPress: vi.fn(),
        smartAlarmEnabledStatus: "checked" as const,
        smartAlarmEnabledOnPress: vi.fn(),
        dslEnabledStatus: "unchecked" as const,
        dslEnabledOnPress: vi.fn(),
        remStimEnabledStatus: "unchecked" as const,
        remStimEnabledOnPress: vi.fn(),
        remStimAudio: { name: "white_noise" },
        remStimAudioMenuOnPress: vi.fn(),
        alarmVolume: 0.8,
        onAlarmVolumeChange: vi.fn(),
        saveButtonPress: vi.fn(),
        cancelButtonPress: vi.fn(),
    };
}

vi.mock("../../hooks/useSetting", () => ({
    useSetting: mockUseSetting,
}));

vi.mock("../../hooks", async () => {
    const { hooksMock } = await import("../support/deviceSize");
    return hooksMock({
        useSetting: mockUseSetting,
    });
});

vi.mock("@react-navigation/native", () => ({
    useNavigation: () => ({ navigate: vi.fn(), goBack: vi.fn() }),
    useRoute: () => ({ params: {} }),
    useFocusEffect: vi.fn(),
}));

const meta = {
    title: "Pages/SettingsScreen",
    parameters: { layout: "fullscreen" },
    component: SettingsScreen,
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                <Story />
            </Provider>
        ),
    ],
} satisfies Meta<typeof SettingsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {
    render: renderAt("mobile", SettingsScreen),
    globals: { viewport: { value: "mobile1", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const MobileLandscape: Story = {
    render: renderAt("mobileLandscape", SettingsScreen),
    globals: { viewport: { value: "mobileLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Tablet: Story = {
    render: renderAt("tablet", SettingsScreen),
    globals: { viewport: { value: "tablet", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const TabletLandscape: Story = {
    render: renderAt("tabletLandscape", SettingsScreen),
    globals: { viewport: { value: "tabletLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Desktop: Story = {
    render: renderAt("desktop", SettingsScreen),
    globals: { viewport: { value: "desktop", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
