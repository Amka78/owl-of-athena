import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { View } from "react-native";
import { Provider } from "react-native-paper";
import { expect, fn } from "storybook/test";
import { LabeledCheckBox } from "../../components/molecules/LabeledCheckBox";
import { Colors, Theme } from "../../constants";

const meta = {
    title: "Molecules/LabeledCheckBox",
    component: LabeledCheckBox,
    tags: ["autodocs"],
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                {/* 実アプリは暗色背景（navy）で使用するため story も合わせる */}
                <View style={{ backgroundColor: Colors.navy, padding: 16 }}>
                    <Story />
                </View>
            </Provider>
        ),
    ],
    argTypes: {
        checkBoxColor: { control: "color" },
        checkBoxUncheckedColor: { control: "color" },
    },
} satisfies Meta<typeof LabeledCheckBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    args: {
        label: "Accept terms",
        labelPlace: "right",
        status: "checked",
        onPress: fn(),
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const Unchecked: Story = {
    args: {
        label: "Unchecked item",
        labelPlace: "left",
        status: "unchecked",
        onPress: fn(),
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};

export const WithDescription: Story = {
    args: {
        label: "Option",
        description: "This is a description",
        labelPlace: "right",
        status: "unchecked",
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
