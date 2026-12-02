import { act, render } from "@testing-library/react-native";

import { ConnectionStates } from "../../../sdk/AuroraConstants";
import { resetChrome, setChrome } from "../chrome";
import { StoryDrawerHeader } from "../StoryDrawerHeader";

describe("StoryDrawerHeader", () => {
    afterEach(() => {
        act(() => {
            resetChrome();
        });
    });

    it("shows menu, bluetooth and logout without a battery while disconnected", () => {
        const { getByTestId, queryByTestId } = render(<StoryDrawerHeader />);
        expect(getByTestId("story-drawer-menu")).toBeTruthy();
        expect(getByTestId("story-drawer-bluetooth")).toBeTruthy();
        expect(getByTestId("story-drawer-logout")).toBeTruthy();
        expect(queryByTestId("story-drawer-battery")).toBeNull();
    });

    it("shows the battery icon when connected", () => {
        const { getByTestId } = render(<StoryDrawerHeader />);
        act(() => {
            setChrome({ connect: ConnectionStates.CONNECTED, batteryLevel: 85 });
        });
        expect(getByTestId("story-drawer-battery")).toBeTruthy();
    });
});
