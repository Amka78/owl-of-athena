import { act, render } from "@testing-library/react-native";

import { ConnectionStates } from "../../../sdk/AuroraConstants";
import { resetChrome, setChrome } from "../chrome";
import { StoryTabBar } from "../StoryTabBar";

describe("StoryTabBar", () => {
    afterEach(() => {
        act(() => {
            resetChrome();
        });
    });

    it("shows the four tabs", () => {
        const { getByTestId } = render(<StoryTabBar />);
        expect(getByTestId("story-tab-home")).toBeTruthy();
        expect(getByTestId("story-tab-profiles")).toBeTruthy();
        expect(getByTestId("story-tab-sessions")).toBeTruthy();
        expect(getByTestId("story-tab-settings")).toBeTruthy();
    });

    it("shows the sessions badge only while connected with unsynced count", () => {
        const { queryByTestId } = render(<StoryTabBar />);
        expect(queryByTestId("session-badge-text")).toBeNull();
        act(() => {
            setChrome({ connect: ConnectionStates.CONNECTED, unsyncedCount: 3 });
        });
        expect(queryByTestId("session-badge-text")).toBeTruthy();
    });

    it("hides the badge when connected but nothing is unsynced", () => {
        const { queryByTestId } = render(<StoryTabBar />);
        act(() => {
            setChrome({ connect: ConnectionStates.CONNECTED, unsyncedCount: 0 });
        });
        expect(queryByTestId("session-badge-text")).toBeNull();
    });
});
