import { act, render } from "@testing-library/react-native";

import { resetHeaderOptions, setHeaderOptions } from "../header";
import { StoryHeader } from "../StoryHeader";

describe("StoryHeader", () => {
    afterEach(() => {
        act(() => {
            resetHeaderOptions();
        });
    });

    it("renders nothing when no header options are set", () => {
        const { toJSON } = render(<StoryHeader />);
        expect(toJSON()).toBeNull();
    });

    it("renders the title when headerShown and headerTitle are set", () => {
        const { getByText } = render(<StoryHeader />);
        act(() => {
            setHeaderOptions({ headerShown: true, headerTitle: "Settings" });
        });
        expect(getByText("Settings")).toBeTruthy();
    });

    it("renders nothing when headerShown is false", () => {
        const { queryByText } = render(<StoryHeader />);
        act(() => {
            setHeaderOptions({ headerShown: false, headerTitle: "Settings" });
        });
        expect(queryByText("Settings")).toBeNull();
    });

    it("keeps the title when unrelated options (headerLeft 等) are set", () => {
        const { queryByText } = render(<StoryHeader />);
        act(() => {
            setHeaderOptions({ headerShown: true, headerTitle: "Settings" });
        });
        expect(queryByText("Settings")).toBeTruthy();
        act(() => {
            // navigation.setOptions による無関係なプロパティでは上書きされない
            setHeaderOptions({});
        });
        expect(queryByText("Settings")).toBeTruthy();
    });

    it("clears the title after resetHeaderOptions", () => {
        const { queryByText } = render(<StoryHeader />);
        act(() => {
            setHeaderOptions({ headerShown: true, headerTitle: "Settings" });
        });
        expect(queryByText("Settings")).toBeTruthy();
        act(() => {
            resetHeaderOptions();
        });
        expect(queryByText("Settings")).toBeNull();
    });
});
