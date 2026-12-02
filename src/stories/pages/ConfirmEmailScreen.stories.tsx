import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { vi } from "vitest";
import { ConfirmEmailScreen } from "../../components/pages/ConfirmEmailScreen";
import { Theme } from "../../constants";
import { renderAt } from "../support/deviceSize";

vi.mock("../../hooks/useConfirmEmail", () => ({
    useConfirmEmail: () => ({
        email: "jane@example.com",
        onCheckPress: vi.fn(),
        onResendPress: vi.fn(),
        onChangeEmailPress: vi.fn(),
        generalError: "",
        successMessage: "",
    }),
}));

vi.mock("../../hooks", async () => {
    const { hooksMock } = await import("../support/deviceSize");
    return hooksMock();
});

vi.mock("@react-navigation/native", () => ({
    useNavigation: () => ({ navigate: vi.fn(), goBack: vi.fn() }),
    useRoute: () => ({ params: {} }),
    useFocusEffect: vi.fn(),
}));

const meta = {
    title: "Pages/ConfirmEmailScreen",
    parameters: { layout: "fullscreen" },
    component: ConfirmEmailScreen,
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                <Story />
            </Provider>
        ),
    ],
} satisfies Meta<typeof ConfirmEmailScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {
    render: renderAt("mobile", ConfirmEmailScreen),
    globals: { viewport: { value: "mobile1", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const MobileLandscape: Story = {
    render: renderAt("mobileLandscape", ConfirmEmailScreen),
    globals: { viewport: { value: "mobileLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Tablet: Story = {
    render: renderAt("tablet", ConfirmEmailScreen),
    globals: { viewport: { value: "tablet", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const TabletLandscape: Story = {
    render: renderAt("tabletLandscape", ConfirmEmailScreen),
    globals: { viewport: { value: "tabletLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Desktop: Story = {
    render: renderAt("desktop", ConfirmEmailScreen),
    globals: { viewport: { value: "desktop", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
