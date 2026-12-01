// Vector 2022's Appearance menu: text size, width and color. In the right
// sidebar when pinned there (on wide screens), or under a button in the
// header. Choices apply at once and are remembered (src/lib/appearance.ts).
import { Palette } from "lucide-react";
import { useId } from "react";

import { setPreference, usePreference, type PreferenceValue } from "../../lib/appearance";
import { Dropdown } from "../Dropdown";

type Choosable = "text" | "width" | "theme";

const OPTIONS: { [N in Choosable]: ReadonlyArray<readonly [PreferenceValue<N>, string]> } = {
  text: [
    ["small", "Small"],
    ["standard", "Standard"],
    ["large", "Large"],
  ],
  width: [
    ["standard", "Standard"],
    ["wide", "Wide"],
  ],
  theme: [
    ["auto", "Automatic"],
    ["light", "Light"],
    ["dark", "Dark"],
  ],
};

function Choice<N extends Choosable>({ name, label }: { name: N; label: string }) {
  const value = usePreference(name);
  const id = useId();
  return (
    <div className="vector-appearance-group" role="radiogroup" aria-labelledby={`${id}-label`}>
      <div id={`${id}-label`} className="vector-menu-heading">
        {label}
      </div>
      {OPTIONS[name].map(([option, text]) => (
        <label key={option} className="vector-radio">
          <input
            type="radio"
            name={id}
            value={option}
            checked={value === option}
            onChange={() => setPreference(name, option)}
          />
          <span>{text}</span>
        </label>
      ))}
    </div>
  );
}

export function AppearancePanel({ placement, onClose }: { placement: "sidebar" | "dropdown"; onClose?: () => void }) {
  return (
    <div className="vector-appearance">
      <div className="vector-pinnable-header">
        <div className="vector-pinnable-header-label">Appearance</div>
        {placement === "dropdown" && (
          <button
            type="button"
            className="vector-pin-button vector-pin-to-sidebar"
            onClick={() => {
              setPreference("appearance", "pinned");
              onClose?.();
            }}
          >
            move to sidebar
          </button>
        )}
        <button
          type="button"
          className="vector-pin-button"
          onClick={() => (placement === "sidebar" ? setPreference("appearance", "unpinned") : onClose?.())}
        >
          hide
        </button>
      </div>
      <Choice name="text" label="Text" />
      <Choice name="width" label="Width" />
      <Choice name="theme" label="Color" />
    </div>
  );
}

/** The header's Appearance button: on narrow screens, and when the menu isn't pinned. */
export function AppearanceDropdown() {
  return (
    <Dropdown
      className="vector-appearance-landmark"
      label="Appearance"
      button={<Palette aria-hidden="true" className="h-5 w-5" />}
      buttonClassName="vector-icon-button"
      align="end"
    >
      {(close) => <AppearancePanel placement="dropdown" onClose={close} />}
    </Dropdown>
  );
}
