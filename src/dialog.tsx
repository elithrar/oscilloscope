"use client";

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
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
  /** Optional fixed bottom bar below the scrolling body. */
  footer?: ReactNode;
  /** Prevent Escape, backdrop clicks and the close button while busy. */
  dismissDisabled?: boolean;
  /** Element to focus on open instead of the heading. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Element to focus after closing, for example when opened from a menu. */
  finalFocus?: () => HTMLElement | null | void;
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
export function Dialog({ open, finalFocus, ...props }: DialogProps) {
  const finalFocusRef = useRef(finalFocus);
  useLayoutEffect(() => {
    finalFocusRef.current = finalFocus;
  });
  const restoreFocus = useCallback(() => finalFocusRef.current?.(), []);
  return open ? <OpenDialog {...props} restoreFocus={restoreFocus} /> : null;
}

function OpenDialog({
  title,
  titleActions,
  children,
  footer,
  dismissDisabled = false,
  initialFocus,
  restoreFocus,
  width,
  bodyRef,
  closeLabel = "Close",
  id,
  className,
  onClose,
}: Omit<DialogProps, "open" | "finalFocus"> & {
  restoreFocus: () => HTMLElement | null | void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const backdropPress = useRef(false);
  const initialFocusRef = useRef(initialFocus);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!dialog || !heading.current) return;
    // React's autoFocus doesn't set autofocus on headings. Set it before showModal
    // so the browser never focuses a header button or opens its tooltip.
    heading.current.autofocus = true;
    dialog.showModal();
    const target = initialFocusRef.current?.current;
    if (target && dialog.contains(target)) {
      target.focus({ preventScroll: true });
    }
    return () => {
      dialog.close();
      // Run after commit so Strict Mode remounts stay connected and callers see updated DOM.
      queueMicrotask(() => {
        if (dialog.isConnected) return;
        const next = restoreFocus();
        if (next?.isConnected) next.focus();
      });
    };
  }, [restoreFocus]);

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
      closedby={dismissDisabled ? "none" : "any"}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!dismissDisabled) onClose();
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
        if (dismissDisabled || !pressedBackdrop || event.target !== dialog || "closedBy" in dialog)
          return;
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
            title={dismissDisabled ? undefined : closeLabel + " (Esc)"}
            type="button"
            shape="square"
            className="osc-dialog-close"
            disabled={dismissDisabled}
            onClick={() => onClose()}
          >
            <XIcon size={20} aria-hidden />
          </Button>
        </div>
        <div className="osc-dialog-body" ref={bodyRef}>
          {children}
        </div>
        {footer != null && footer !== false && <div className="osc-dialog-footer">{footer}</div>}
      </KumoPortalProvider>
    </dialog>
  );
}
