import { afterEach, describe, expect, it } from "vitest";

import { ConnectionStates } from "../../../sdk/AuroraConstants";
import { DEFAULT_CHROME, resetChrome, setChrome } from "../chrome";
import { getPageChrome } from "../pageChrome";

describe("chrome store", () => {
    afterEach(() => {
        resetChrome();
    });

    it("defaults to a disconnected main/home chrome", () => {
        expect(DEFAULT_CHROME).toEqual({
            family: "main",
            section: "home",
            role: "user",
            drawerOpen: false,
            connect: ConnectionStates.DISCONNECTED,
            batteryLevel: 85,
            currentFirmwareVersion: "1.0.0",
            error: "",
            unsyncedCount: 0,
        });
    });

    it("merges patches without touching the default reference", () => {
        setChrome({ section: "sessions", connect: ConnectionStates.CONNECTED });
        setChrome({ unsyncedCount: 4 });
        resetChrome();
        expect(DEFAULT_CHROME.section).toBe("home");
        expect(DEFAULT_CHROME.connect).toBe(ConnectionStates.DISCONNECTED);
    });
});

describe("getPageChrome", () => {
    it("maps screens to their drawer section", () => {
        expect(getPageChrome("HomeScreen")).toEqual({ family: "main", section: "home" });
        expect(getPageChrome("SettingsScreen")).toEqual({ family: "main", section: "home" });
        expect(getPageChrome("AccountScreen")).toEqual({ family: "main", section: "settings" });
        expect(getPageChrome("AdminMenuScreen")).toEqual({ family: "main", section: "admin" });
        expect(getPageChrome("SessionListScreen")).toEqual({
            family: "main",
            section: "sessions",
        });
        expect(getPageChrome("ProfileDesktopScreen")).toEqual({
            family: "main",
            section: "profiles",
        });
    });

    it("marks unauthenticated screens as chrome-less", () => {
        expect(getPageChrome("LoginScreen")).toEqual({ family: "unauth", section: "home" });
        expect(getPageChrome("WelcomeScreen")).toEqual({ family: "unauth", section: "home" });
    });

    it("marks MainScreen as app (self-contained chrome)", () => {
        expect(getPageChrome("MainScreen")).toEqual({ family: "app", section: "home" });
    });

    it("falls back to main/home for unknown screens", () => {
        expect(getPageChrome("UnknownScreen")).toEqual({ family: "main", section: "home" });
    });
});
