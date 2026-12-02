import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { Meta, StoryObj } from "@storybook/react";
import React from "react";
import { View } from "react-native";
import { Provider } from "react-native-paper";
import { expect } from "storybook/test";
import { OptionCheckBoxes } from "../../components/molecules/OptionCheckBoxes";
import { Colors, Theme } from "../../constants";

const leftIcon = (props: any) => (
    <View style={props.style}>
        <MaterialCommunityIcons name="filter" size={24} color={props.color} />
    </View>
);

const meta = {
    title: "Molecules/OptionCheckBoxes",
    component: OptionCheckBoxes,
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
} satisfies Meta<typeof OptionCheckBoxes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
    args: {
        title: "File Streams",
        description: "Select data streams to record",
        left: leftIcon,
        disabled: false,
        value: 0,
        field: { type: "checkboxes", choices: "", labelNone: "None" },
        onValueChange: () => {},
    },
    play: async ({ canvasElement }) => {
        expect(canvasElement).toBeTruthy();
    },
};
