import { createElement, createRef } from "react";
import { Dialog, type DialogProps } from "oscilloscope/dialog";

const panel = {
  open: true,
  onClose: () => {},
  children: "Channel 1",
  bodyRef: createRef<HTMLDivElement>(),
  width: 1150,
} satisfies Omit<DialogProps, "title">;

createElement(Dialog, { ...panel, title: "Capture results" });
createElement(Dialog, { ...panel, title: createElement("span", null, "Capture"), width: "54rem" });
// @ts-expect-error The visible heading supplies the accessible name.
createElement(Dialog, panel);
