import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { vi } from "vitest";
import { ProfileListScreen } from "../../components/pages/ProfileListScreen";
import { Theme } from "../../constants";
import { renderAt } from "../support/deviceSize";

vi.mock("../../hooks/profiles/useProfileList", () => ({
    useProfileList: () => ({
        showFilter: false,
        filterCondition: {
            showOfficial: true,
            showCommunity: true,
            showPrivate: true,
        },
        onShowOfficialPress: vi.fn(),
        onShowCommunityPress: vi.fn(),
        onShowPrivatePress: vi.fn(),
        onFilterPress: vi.fn(),
        onRefreshPress: vi.fn(),
        userId: "guest",
        list: [],
        onStarPress: vi.fn(),
        onSelectProfile: vi.fn(),
        onDeleteProfile: vi.fn(),
    }),
}));

vi.mock("../../hooks", async () => {
    const { hooksMock } = await import("../support/deviceSize");
    return hooksMock({
        useProfileList: () => ({
            showFilter: false,
            filterCondition: {
                showOfficial: true,
                showCommunity: true,
                showPrivate: true,
            },
            onShowOfficialPress: vi.fn(),
            onShowCommunityPress: vi.fn(),
            onShowPrivatePress: vi.fn(),
            onFilterPress: vi.fn(),
            onRefreshPress: vi.fn(),
            userId: "guest",
            list: [],
            onStarPress: vi.fn(),
            onSelectProfile: vi.fn(),
            onDeleteProfile: vi.fn(),
        }),
    });
});

vi.mock("@react-navigation/native", () => ({
    useNavigation: () => ({
        navigate: vi.fn(),
        goBack: vi.fn(),
        setOptions: vi.fn(),
    }),
    useRoute: () => ({ params: {} }),
    useFocusEffect: vi.fn(),
}));

const meta = {
    title: "Pages/ProfileListScreen",
    parameters: { layout: "fullscreen" },
    component: ProfileListScreen,
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                <Story />
            </Provider>
        ),
    ],
} satisfies Meta<typeof ProfileListScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {
    render: renderAt("mobile", ProfileListScreen),
    globals: { viewport: { value: "mobile1", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const MobileLandscape: Story = {
    render: renderAt("mobileLandscape", ProfileListScreen),
    globals: { viewport: { value: "mobileLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Tablet: Story = {
    render: renderAt("tablet", ProfileListScreen),
    globals: { viewport: { value: "tablet", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const TabletLandscape: Story = {
    render: renderAt("tabletLandscape", ProfileListScreen),
    globals: { viewport: { value: "tabletLandscape", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Desktop: Story = {
    render: renderAt("desktop", ProfileListScreen),
    globals: { viewport: { value: "desktop", isRotated: false } },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
