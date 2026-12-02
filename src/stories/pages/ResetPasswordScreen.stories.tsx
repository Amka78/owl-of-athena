import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { vi } from "vitest";
import { ResetPasswordScreen } from "../../components/pages/ResetPasswordScreen";
import { Theme } from "../../constants";
import { renderAt } from "../support/deviceSize";

// ResetPasswordScreen は useConvertibleHeader をバレルではなく直接モジュールから import する。
vi.mock("../../hooks/useConvertibleHeader", async () => {
    const { mockUseConvertibleHeader } = await import("../support/deviceSize");
    return { useConvertibleHeader: mockUseConvertibleHeader };
});

vi.mock("../../hooks", async () => {
    const { hooksMock } = await import("../support/deviceSize");
    return hooksMock({
        usePasswordReset: () => ({
            state: "request",
            newPassword: { value: "", onChangeText: vi.fn(), onEndEditing: vi.fn(), error: "" },
            confirmPassword: {
                value: "",
                onChangeText: vi.fn(),
                onEndEditing: vi.fn(),
                error: "",
            },
            errorText: "",
            onSavePress: vi.fn(),
            onGoLoginPress: vi.fn(),
            onRequestNewLinkPress: vi.fn(),
        }),
    });
});

vi.mock("@react-navigation/native", () => ({
    useNavigation: () => ({ navigate: vi.fn(), goBack: vi.fn() }),
    useRoute: () => ({ params: {} }),
    useFocusEffect: vi.fn(),
}));

const meta = {
    title: "Pages/ResetPasswordScreen",
    parameters: { layout: "fullscreen" },
    component: ResetPasswordScreen,
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                <Story />
            </Provider>
        ),
    ],
} satisfies Meta<typeof ResetPasswordScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {
    render: renderAt("mobile", ResetPasswordScreen),
    globals: { viewport: { value: "mobile1", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const MobileLandscape: Story = {
    render: renderAt("mobileLandscape", ResetPasswordScreen),
    globals: { viewport: { value: "mobileLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Tablet: Story = {
    render: renderAt("tablet", ResetPasswordScreen),
    globals: { viewport: { value: "tablet", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const TabletLandscape: Story = {
    render: renderAt("tabletLandscape", ResetPasswordScreen),
    globals: { viewport: { value: "tabletLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Desktop: Story = {
    render: renderAt("desktop", ResetPasswordScreen),
    globals: { viewport: { value: "desktop", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
