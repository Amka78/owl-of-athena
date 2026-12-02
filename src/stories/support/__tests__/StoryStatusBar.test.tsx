import { act, render } from "@testing-library/react-native";

import { ConnectionStates } from "../../../sdk/AuroraConstants";
import { resetChrome, setChrome } from "../chrome";
import { StoryStatusBar } from "../StoryStatusBar";

describe("StoryStatusBar", () => {
    afterEach(() => {
        act(() => {
            resetChrome();
        });
    });

    it("shows the disconnected label by default", () => {
        const { getByText } = render(<StoryStatusBar />);
        expect(getByText("Aurora disconnected.")).toBeTruthy();
    });

    it("shows the connected label with firmware version and battery level", () => {
        const { getByText } = render(<StoryStatusBar />);
        act(() => {
            setChrome({
                connect: ConnectionStates.CONNECTED,
                currentFirmwareVersion: "2.0.0",
                batteryLevel: 55,
            });
        });
        expect(getByText("AuroraStatus:Connected Version:2.0.0 Battery:55%")).toBeTruthy();
    });

    it("shows the error message instead of the state label", () => {
        const { getByText, queryByText } = render(<StoryStatusBar />);
        act(() => {
            setChrome({ error: "ERR_TEST" });
        });
        expect(getByText("ERR_TEST")).toBeTruthy();
        expect(queryByText("Aurora disconnected.")).toBeNull();
    });
});
