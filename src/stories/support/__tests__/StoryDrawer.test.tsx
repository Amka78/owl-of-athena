import { act, render } from "@testing-library/react-native";

import { ConnectionStates } from "../../../sdk/AuroraConstants";
import { resetChrome, setChrome } from "../chrome";
import { StoryDrawerPanel, StoryDrawerRail } from "../StoryDrawer";

describe("StoryDrawerPanel", () => {
    afterEach(() => {
        act(() => {
            resetChrome();
        });
    });

    it("shows the four user items with labels", () => {
        const { getByText, queryByTestId } = render(<StoryDrawerPanel />);
        expect(queryByTestId("drawer-item-home")).toBeTruthy();
        expect(queryByTestId("drawer-item-profiles")).toBeTruthy();
        expect(queryByTestId("drawer-item-sessions")).toBeTruthy();
        expect(queryByTestId("drawer-item-settings")).toBeTruthy();
        expect(queryByTestId("drawer-item-admin")).toBeNull();
        expect(getByText("Main")).toBeTruthy();
        expect(getByText("Account")).toBeTruthy();
    });

    it("shows the admin item when the role is admin", () => {
        const { getByTestId } = render(<StoryDrawerPanel />);
        act(() => {
            setChrome({ role: "admin" });
        });
        expect(getByTestId("drawer-item-admin")).toBeTruthy();
    });
});

describe("StoryDrawerRail", () => {
    afterEach(() => {
        act(() => {
            resetChrome();
        });
    });

    it("renders nothing while the drawer is closed", () => {
        const { queryByTestId } = render(<StoryDrawerRail />);
        expect(queryByTestId("story-drawer-rail")).toBeNull();
    });

    it("shows the icon rail when opened", () => {
        const { getByTestId } = render(<StoryDrawerRail />);
        act(() => {
            setChrome({ drawerOpen: true, connect: ConnectionStates.CONNECTED, unsyncedCount: 7 });
        });
        expect(getByTestId("story-drawer-rail")).toBeTruthy();
        expect(getByTestId("rail-item-home")).toBeTruthy();
        // 接続中は Sessions に未同期バッジが付く（MainDrawerNavigator と同じ条件）
        expect(getByTestId("session-badge-text")).toBeTruthy();
    });
});
