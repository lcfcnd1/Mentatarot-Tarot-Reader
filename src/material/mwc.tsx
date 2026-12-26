import React, { type ComponentProps } from "react";
import { createComponent } from "@lit/react";
import { MdFilledButton } from "@material/web/button/filled-button.js";
import { MdFilledTonalButton } from "@material/web/button/filled-tonal-button.js";
import { MdOutlinedButton } from "@material/web/button/outlined-button.js";
import { MdTextButton } from "@material/web/button/text-button.js";
import { MdIconButton } from "@material/web/iconbutton/icon-button.js";
import { MdOutlinedIconButton } from "@material/web/iconbutton/outlined-icon-button.js";
import { MdCheckbox } from "@material/web/checkbox/checkbox.js";
import { MdSwitch } from "@material/web/switch/switch.js";
import { MdOutlinedTextField } from "@material/web/textfield/outlined-text-field.js";
import { MdOutlinedSelect } from "@material/web/select/outlined-select.js";
import { MdSelectOption } from "@material/web/select/select-option.js";
import { MdFilterChip } from "@material/web/chips/filter-chip.js";
import { MdAssistChip } from "@material/web/chips/assist-chip.js";
import { MdChipSet } from "@material/web/chips/chip-set.js";
import { MdTabs } from "@material/web/tabs/tabs.js";
import { MdPrimaryTab } from "@material/web/tabs/primary-tab.js";
import { MdList } from "@material/web/list/list.js";
import { MdListItem } from "@material/web/list/list-item.js";
import { MdDivider } from "@material/web/divider/divider.js";
import { MdCircularProgress } from "@material/web/progress/circular-progress.js";
import { MdLinearProgress } from "@material/web/progress/linear-progress.js";
import { MdNavigationBar } from "@material/web/labs/navigationbar/navigation-bar.js";
import { MdNavigationTab } from "@material/web/labs/navigationtab/navigation-tab.js";
import { MdOutlinedCard } from "@material/web/labs/card/outlined-card.js";
import { MdFilledCard } from "@material/web/labs/card/filled-card.js";
import { MdElevatedCard } from "@material/web/labs/card/elevated-card.js";

export const MdFilledButtonEl = createComponent({
  tagName: "md-filled-button",
  elementClass: MdFilledButton,
  react: React,
  events: { onClick: "click" },
});

export const MdFilledTonalButtonEl = createComponent({
  tagName: "md-filled-tonal-button",
  elementClass: MdFilledTonalButton,
  react: React,
  events: { onClick: "click" },
});

export const MdOutlinedButtonEl = createComponent({
  tagName: "md-outlined-button",
  elementClass: MdOutlinedButton,
  react: React,
  events: { onClick: "click" },
});

export const MdTextButtonEl = createComponent({
  tagName: "md-text-button",
  elementClass: MdTextButton,
  react: React,
  events: { onClick: "click" },
});

export const MdIconButtonEl = createComponent({
  tagName: "md-icon-button",
  elementClass: MdIconButton,
  react: React,
  events: { onClick: "click" },
});

export const MdOutlinedIconButtonEl = createComponent({
  tagName: "md-outlined-icon-button",
  elementClass: MdOutlinedIconButton,
  react: React,
  events: { onClick: "click" },
});

export const MdCheckboxEl = createComponent({
  tagName: "md-checkbox",
  elementClass: MdCheckbox,
  react: React,
  events: { onInput: "input", onChange: "change" },
});

export const MdSwitchEl = createComponent({
  tagName: "md-switch",
  elementClass: MdSwitch,
  react: React,
  events: { onInput: "input", onChange: "change" },
});

export const MdOutlinedTextFieldEl = createComponent({
  tagName: "md-outlined-text-field",
  elementClass: MdOutlinedTextField,
  react: React,
  events: { onInput: "input", onChange: "change" },
});

export const MdOutlinedSelectEl = createComponent({
  tagName: "md-outlined-select",
  elementClass: MdOutlinedSelect,
  react: React,
  events: { onInput: "input", onChange: "change" },
});

export const MdSelectOptionEl = createComponent({
  tagName: "md-select-option",
  elementClass: MdSelectOption,
  react: React,
  events: { onClick: "click" },
});

export const MdFilterChipEl = createComponent({
  tagName: "md-filter-chip",
  elementClass: MdFilterChip,
  react: React,
  events: { onClick: "click" },
});

export const MdAssistChipEl = createComponent({
  tagName: "md-assist-chip",
  elementClass: MdAssistChip,
  react: React,
  events: { onClick: "click" },
});

export const MdChipSetEl = createComponent({
  tagName: "md-chip-set",
  elementClass: MdChipSet,
  react: React,
});

export const MdTabsEl = createComponent({
  tagName: "md-tabs",
  elementClass: MdTabs,
  react: React,
  events: { onChange: "change" },
});

export const MdPrimaryTabEl = createComponent({
  tagName: "md-primary-tab",
  elementClass: MdPrimaryTab,
  react: React,
});

export const MdListEl = createComponent({
  tagName: "md-list",
  elementClass: MdList,
  react: React,
});

export const MdListItemEl = createComponent({
  tagName: "md-list-item",
  elementClass: MdListItem,
  react: React,
  events: { onClick: "click" },
});

export const MdDividerEl = createComponent({
  tagName: "md-divider",
  elementClass: MdDivider,
  react: React,
});

export const MdCircularProgressEl = createComponent({
  tagName: "md-circular-progress",
  elementClass: MdCircularProgress,
  react: React,
});

export const MdLinearProgressEl = createComponent({
  tagName: "md-linear-progress",
  elementClass: MdLinearProgress,
  react: React,
});

export const MdNavigationBarEl = createComponent({
  tagName: "md-navigation-bar",
  elementClass: MdNavigationBar,
  react: React,
  events: {
    onNavigationBarActivated: "navigation-bar-activated",
  },
});

export const MdNavigationTabEl = createComponent({
  tagName: "md-navigation-tab",
  elementClass: MdNavigationTab,
  react: React,
});

export const MdOutlinedCardEl = createComponent({
  tagName: "md-outlined-card",
  elementClass: MdOutlinedCard,
  react: React,
});

export const MdFilledCardEl = createComponent({
  tagName: "md-filled-card",
  elementClass: MdFilledCard,
  react: React,
});

export const MdElevatedCardEl = createComponent({
  tagName: "md-elevated-card",
  elementClass: MdElevatedCard,
  react: React,
});

/** Icono Material Symbols (24dp) */
export function MdSymbol({
  name,
  className = "",
  filled = false,
  slot,
}: {
  name: string;
  className?: string;
  filled?: boolean;
  slot?: string;
}) {
  return (
    <span
      slot={slot}
      className={`material-symbols-outlined m3-icon ${filled ? "m3-icon-filled" : ""} ${className}`}
      aria-hidden
    >
      {name}
    </span>
  );
}

export type TextFieldProps = ComponentProps<typeof MdOutlinedTextFieldEl>;

/** Campo de texto controlado con label flotante M3 */
export function M3TextField({
  value,
  onValueChange,
  ...rest
}: Omit<TextFieldProps, "onInput"> & {
  onValueChange: (value: string) => void;
}) {
  return (
    <MdOutlinedTextFieldEl
      {...rest}
      value={value}
      onInput={(e: Event) => {
        const t = e.target as MdOutlinedTextField;
        onValueChange(t.value);
      }}
    />
  );
}

/** Campo fecha: el text field M3 no tipa `date`, pero el input nativo lo soporta. */
export function M3DateField({
  value,
  onValueChange,
  label,
  required,
}: {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  required?: boolean;
}) {
  return (
    <MdOutlinedTextFieldEl
      label={label}
      required={required}
      value={value}
      type={"date" as "text"}
      onInput={(e: Event) => {
        const t = e.target as MdOutlinedTextField;
        onValueChange(t.value);
      }}
    />
  );
}

export function M3Select({
  label,
  value,
  onValueChange,
  required,
  children,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <MdOutlinedSelectEl
      label={label}
      required={required}
      value={value}
      onInput={(e: Event) => {
        const t = e.target as MdOutlinedSelect;
        onValueChange(t.value);
      }}
    >
      {children}
    </MdOutlinedSelectEl>
  );
}

export function M3FormError({ message }: { message: string }) {
  if (!message) return null;
  return <p className="m3-body-medium m3-text-error">{message}</p>;
}