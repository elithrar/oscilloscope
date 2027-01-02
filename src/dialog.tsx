"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { Button, KumoPortalProvider } from "@cloudflare/kumo";
import { XIcon } from "@phosphor-icons/react";

export interface DialogProps {
  open: boolean;
  /** Set open to false when the user dismisses the dialog. */
  onClose: () => void;
  /** Visible, non-interactive heading and accessible name. */
  title: string | ReactElement;
  /** Optional controls beside the title, outside the accessible name. */
  titleActions?: ReactNode;
  children: ReactNode;
  /** CSS width or a number in pixels. The viewport still limits the panel. */
  width?: CSSProperties["width"];
  /** The scrollable content region, for example to reset scroll on a tab change. */
  bodyRef?: Ref<HTMLDivElement>;
  closeLabel?: string;
  id?: string;
  className?: string;
}

function isOutside(dialog: HTMLDialogElement, x: number, y: number) {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return x < left || x > right || y < top || y > bottom;
}

/** A controlled modal for inspecting data with a fixed title and a scrolling body. */
export function Dialog({ open, ...props }: DialogProps) {
  return open ? <OpenDialog {...props} /> : null;
}

function OpenDialog({
  title,
  titleActions,
  children,
  width,
  bodyRef,
  closeLabel = "Close",
  id,
  className,
  onClose,
}: Omit<DialogProps, "open">) {
  const modal = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const backdropPress = useRef(false);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!dialog || !heading.current) return;
    // React's autoFocus doesn't set autofocus on headings. Set it before showModal
    // so the browser never focuses a header button or opens its tooltip.
    heading.current.autofocus = true;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useLayoutEffect(() => {
    // Replacing a view can remove the focused control. Leave live controls,
    // nested dialogs and Kumo popups alone.
    const dialog = modal.current;
    if (!dialog?.open) return;
    const { activeElement, body } = dialog.ownerDocument;
    if (activeElement === dialog || activeElement === body) {
      heading.current?.focus({ preventScroll: true });
    }
  });

  return (
    // Native dialogs dispatch backdrop clicks on the dialog itself. Escape uses cancel.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={modal}
      id={id}
      aria-labelledby={titleId}
      className={className ? "osc-dialog " + className : "osc-dialog"}
      style={{ width }}
      closedby="any"
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // A form with method="dialog" can also close the modal. Ignore stale
        // close events from a Strict Mode remount.
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        const dialog = event.currentTarget;
        backdropPress.current =
          event.target === dialog && isOutside(dialog, event.clientX, event.clientY);
      }}
      onClick={(event) => {
        const dialog = event.currentTarget;
        const pressedBackdrop = backdropPress.current;
        backdropPress.current = false;
        if (!pressedBackdrop || event.target !== dialog || "closedBy" in dialog) return;
        if (isOutside(dialog, event.clientX, event.clientY)) onClose();
      }}
    >
      <KumoPortalProvider container={modal}>
        <div className="osc-dialog-header">
          <h2 ref={heading} id={titleId} tabIndex={-1}>
            {title}
          </h2>
          {titleActions}
          <Button
            aria-label={closeLabel}
            title={closeLabel + " (Esc)"}
            type="button"
            shape="square"
            className="osc-dialog-close"
            onClick={() => onClose()}
          >
            <XIcon size={20} aria-hidden />
          </Button>
        </div>
        <div className="osc-dialog-body" ref={bodyRef}>
          {children}
        </div>
      </KumoPortalProvider>
    </dialog>
  );
}

export interface AboutDialogProps extends Omit<DialogProps, "children"> {
  /** Wordmark, SVG, or image rendered inside the framed logo plate. */
  logo?: ReactNode;
  /** Optional version or build label shown above the info lines. */
  version?: ReactNode;
  /** License notice or link (for example `<a href="...">BSD-3-Clause license</a>`). */
  license?: ReactNode;
  /** Short description of the application or tool. */
  description?: ReactNode;
  /** Author or maintainer attribution line. */
  credit?: ReactNode;
  /** Additional centered lines or controls rendered below the structured fields. */
  children?: ReactNode;
  /** Background color for `.osc-about-logo-plate` (defaults to `#000000`). */
  plateBackground?: CSSProperties["backgroundColor"];
  /** Wrap `logo` in the framed `.osc-about-logo-plate`. Defaults to `true`. */
  showPlate?: boolean;
}

/** A System OS-style About modal with a framed logo plate and centered details. */
export function AboutDialog({
  logo,
  version,
  license,
  description,
  credit,
  children,
  plateBackground,
  showPlate = true,
  className,
  ...dialogProps
}: AboutDialogProps) {
  const hasLines =
    version != null || license != null || description != null || credit != null || children != null;
  const plateStyle =
    plateBackground !== undefined
      ? ({ "--osc-about-plate-bg": plateBackground } as CSSProperties)
      : undefined;

  return (
    <Dialog
      {...dialogProps}
      className={className ? "osc-about-dialog " + className : "osc-about-dialog"}
    >
      {logo != null &&
        (showPlate ? (
          <div className="osc-about-logo-plate" style={plateStyle}>
            {logo}
          </div>
        ) : (
          logo
        ))}
      {hasLines && (
        <div className="osc-about-lines">
          {version != null && <p className="osc-about-version">{version}</p>}
          {license != null && <p>{license}</p>}
          {description != null && <p>{description}</p>}
          {credit != null && <p>{credit}</p>}
          {children}
        </div>
      )}
    </Dialog>
  );
}
