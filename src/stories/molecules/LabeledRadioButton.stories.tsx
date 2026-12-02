import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { View } from "react-native";
import { Provider, RadioButton } from "react-native-paper";
import { expect } from "storybook/test";
import { LabeledRadioButton } from "../../components/molecules/LabeledRadioButton";
import { Colors, Theme } from "../../constants";

const meta = {
    title: "Molecules/LabeledRadioButton",
    component: LabeledRadioButton,
    tags: ["autodocs"],
    decorators: [
        (Story: any) => (
            <Provider theme={Theme}>
                {/* 実アプリは暗色背景（navy）で使用するため story も合わせる */}
                <View style={{ backgroundColor: Colors.navy, padding: 16 }}>
                    <RadioButton.Group value="option1" onValueChange={() => {}}>
                        <Story />
                    </RadioButton.Group>
                </View>
            </Provider>
        ),
    ],
    argTypes: {
        radioButtonColor: { control: "color" },
        radioButtonUncheckedColor: { control: "color" },
    },
} satisfies Meta<typeof LabeledRadioButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    args: {
        value: "option1",
        label: "Option 1",
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
