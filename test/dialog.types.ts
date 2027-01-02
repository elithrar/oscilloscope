import { createElement, createRef } from "react";
import { AboutDialog, Dialog, type AboutDialogProps, type DialogProps } from "oscilloscope/dialog";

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

const about = {
  open: true,
  onClose: () => {},
  title: "About Weir",
  logo: createElement("img", { src: "/weir-logo.svg", alt: "weir" }),
  version: "v0.1.0",
  license: createElement("a", { href: "https://github.com/elithrar/weir" }, "BSD-3-Clause license"),
  description: "weir is an LLM gateway designed to be self-hosted.",
  credit: "Built by Matt Silverlock.",
  plateBackground: "#000000",
  showPlate: true,
} satisfies AboutDialogProps;

createElement(AboutDialog, about);
createElement(AboutDialog, { open: false, onClose: () => {}, title: "About Oscilloscope" });
// @ts-expect-error AboutDialog requires title for its accessible name.
createElement(AboutDialog, { open: true, onClose: () => {} });
