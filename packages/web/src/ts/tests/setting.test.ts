import { describe, expect, it, vi } from "vitest";
import { BooleanSetting, NumberSetting, StringSetting } from "../setting";

function createCheckbox(checked: boolean): HTMLInputElement {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = checked;
    return input;
}

function createTextInput(value: string): HTMLInputElement {
    const input = document.createElement("input");
    input.value = value;
    return input;
}

describe("BooleanSetting", () => {
    it("reads and writes whether the checkbox is checked", () => {
        const input = createCheckbox(false);
        const setting = new BooleanSetting("darkMode", input);

        setting.value = true;

        expect(input.checked).toBe(true);
        input.checked = false;
        expect(setting.value).toBe(false);
    });

    it("keeps the initial value as the default", () => {
        const setting = new BooleanSetting("darkMode", createCheckbox(true));

        setting.value = false;

        expect(setting.defaultValue).toBe(true);
    });
});

describe("StringSetting", () => {
    it("reads and writes the input's value", () => {
        const input = createTextInput("marker");
        const setting = new StringSetting("markerType", input, ["marker", "pointyCircle"] as const);

        setting.value = "pointyCircle";

        expect(input.value).toBe("pointyCircle");
        expect(setting.value).toBe("pointyCircle");
    });

    it("reads the default value when the input's value isn't a valid option", () => {
        const input = createTextInput("NZL_WLG");
        const setting = new StringSetting("currentRegion", input, ["SMART", "NZL_AKL"]);

        expect(setting.value).toBe("SMART");

        setting.value = "SMART";

        expect(input.value).toBe("SMART");
    });

    it("reads the default value when the filter rejects the option", () => {
        const input = createTextInput("AUS_SYD");
        const setting = new StringSetting("currentRegion", input, ["SMART", "AUS_SYD", "NZL_AKL"]);

        setting.setFilter(option => option === "NZL_AKL");

        expect(setting.value).toBe("SMART");

        setting.value = "NZL_AKL";

        expect(setting.value).toBe("NZL_AKL");
    });

    it("only allows the filter to be set once", () => {
        const setting = new StringSetting("currentRegion", createTextInput("SMART"), ["SMART", "NZL_AKL"]);

        setting.setFilter(() => true);

        expect(() => setting.setFilter(() => true)).toThrow("Filter is already set");
    });
});

describe("NumberSetting", () => {
    it("reads and writes the input's value as a number", () => {
        const input = createTextInput("1.5");
        const setting = new NumberSetting<"zoom", number>("zoom", input);

        expect(setting.value).toBe(1.5);

        setting.value = 12;

        expect(input.value).toBe("12");
        expect(setting.defaultValue).toBe(1.5);
    });
});

describe("Setting change listeners", () => {
    it("calls a new listener with the current value", () => {
        const setting = new BooleanSetting("darkMode", createCheckbox(true));
        const listener = vi.fn();

        setting.addChangeListener(listener);

        expect(listener).toHaveBeenCalledExactlyOnceWith(true, "darkMode");
    });

    it("doesn't call a new listener when triggerNow is false", () => {
        const setting = new BooleanSetting("darkMode", createCheckbox(true));
        const listener = vi.fn();

        setting.addChangeListener(listener, false);

        expect(listener).not.toHaveBeenCalled();
    });

    it("notifies change listeners, but not user change listeners, when set in code", () => {
        const setting = new StringSetting("currentRegion", createTextInput("SMART"), ["SMART", "NZL_AKL"]);
        const listener = vi.fn();
        const userListener = vi.fn();
        setting.addChangeListener(listener, false);
        setting.addUserChangeListener(userListener);

        setting.value = "NZL_AKL";

        expect(listener).toHaveBeenCalledExactlyOnceWith("NZL_AKL", "currentRegion");
        expect(userListener).not.toHaveBeenCalled();
    });

    it("notifies both kinds of listener when the user changes the input", () => {
        const input = createCheckbox(false);
        const setting = new BooleanSetting("darkMode", input);
        const listener = vi.fn();
        const userListener = vi.fn();
        setting.addChangeListener(listener, false);
        setting.addUserChangeListener(userListener);

        input.checked = true;
        input.dispatchEvent(new Event("change"));

        expect(listener).toHaveBeenCalledExactlyOnceWith(true, "darkMode");
        expect(userListener).toHaveBeenCalledExactlyOnceWith(true, "darkMode");
    });

    it("doesn't notify when set to the value it already has", () => {
        const boolSetting = new BooleanSetting("darkMode", createCheckbox(true));
        const numberSetting = new NumberSetting("zoom", createTextInput("12"));
        const listener = vi.fn();
        boolSetting.addChangeListener(listener, false);
        numberSetting.addChangeListener(listener, false);

        boolSetting.value = true;
        numberSetting.value = 12;

        expect(listener).not.toHaveBeenCalled();
    });

    it("stops notifying a removed listener", () => {
        const setting = new BooleanSetting("darkMode", createCheckbox(false));
        const listener = vi.fn();
        setting.addChangeListener(listener, false);

        setting.removeChangeListener(listener);
        setting.value = true;

        expect(listener).not.toHaveBeenCalled();
    });
});
