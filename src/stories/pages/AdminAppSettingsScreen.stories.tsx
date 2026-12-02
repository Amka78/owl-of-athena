import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { vi } from "vitest";
import { AdminAppSettingsScreen } from "../../components/pages/AdminAppSettingsScreen";
import { Theme } from "../../constants";
import { renderAt } from "../support/deviceSize";

vi.mock("../../hooks/useAdmin", () => ({
    useAdmin: () => ({
        loading: false,
        fetchIssues: async () => [],
        fetchMessages: async () => [],
        apiBaseUrl: "https://api.iwinks.org",
        setApiBaseUrl: vi.fn(),
    }),
}));

vi.mock("../../hooks", async () => {
    const { hooksMock } = await import("../support/deviceSize");
    return hooksMock();
});

const meta = {
    title: "Pages/AdminAppSettingsScreen",
    parameters: { layout: "fullscreen" },
    component: AdminAppSettingsScreen,
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                <Story />
            </Provider>
        ),
    ],
} satisfies Meta<typeof AdminAppSettingsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {
    render: renderAt("mobile", AdminAppSettingsScreen),
    globals: { viewport: { value: "mobile1", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const MobileLandscape: Story = {
    render: renderAt("mobileLandscape", AdminAppSettingsScreen),
    globals: { viewport: { value: "mobileLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Tablet: Story = {
    render: renderAt("tablet", AdminAppSettingsScreen),
    globals: { viewport: { value: "tablet", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const TabletLandscape: Story = {
    render: renderAt("tabletLandscape", AdminAppSettingsScreen),
    globals: { viewport: { value: "tabletLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Desktop: Story = {
    render: renderAt("desktop", AdminAppSettingsScreen),
    globals: { viewport: { value: "desktop", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
