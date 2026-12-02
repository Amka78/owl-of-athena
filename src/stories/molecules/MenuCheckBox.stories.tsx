import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { View } from "react-native";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { MenuCheckBox } from "../../components/molecules/MenuCheckBox";
import { Colors, Theme } from "../../constants";

const meta = {
    title: "Molecules/MenuCheckBox",
    component: MenuCheckBox,
    tags: ["autodocs"],
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                {/* 実アプリはメニュー背景（navy）で使用するため story も合わせる */}
                <View style={{ backgroundColor: Colors.navy, padding: 16 }}>
                    <Story />
                </View>
            </Provider>
        ),
    ],
} satisfies Meta<typeof MenuCheckBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Checked: Story = {
    args: {
        label: "Enable feature",
        status: "checked",
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Unchecked: Story = {
    args: {
        label: "Enable feature",
        status: "unchecked",
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
