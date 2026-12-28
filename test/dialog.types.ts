import { createElement, createRef } from "react";
import { Dialog, type DialogProps } from "oscilloscope/dialog";

const panel = {
  open: true,
  onClose: () => {},
  children: "Channel 1",
  bodyRef: createRef<HTMLDivElement>(),
  width: 1150,
} satisfies Omit<DialogProps, "title">;

const input = createRef<HTMLInputElement>();
const trigger = createRef<HTMLButtonElement>();

createElement(Dialog, { ...panel, title: "Capture results" });
createElement(Dialog, {
  ...panel,
  title: createElement("span", null, "Capture"),
  width: "54rem",
  footer: createElement("button", null, "Done"),
  dismissDisabled: true,
  initialFocus: input,
  finalFocus: () => trigger.current,
});
createElement(Dialog, {
  ...panel,
  title: "Capture results",
  finalFocus: () => {
    trigger.current?.focus();
  },
});
// @ts-expect-error The visible heading supplies the accessible name.
createElement(Dialog, panel);
