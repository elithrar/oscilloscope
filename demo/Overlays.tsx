import { useState } from "react";
import {
  Button,
  cn,
  DeleteResource,
  Dialog,
  DropdownMenu,
  LayerDialog,
  Popover,
  Select,
  Switch,
  Tooltip,
  useKumoToastManager,
} from "@cloudflare/kumo";
import { CaretDownIcon, CheckIcon, InfoIcon, QuestionIcon, TrashIcon } from "@phosphor-icons/react";
import { AboutDialog, Dialog as OscilloscopeDialog } from "oscilloscope/dialog";
import { Results } from "./Data";

export function Actions() {
  const [measurement, setMeasurement] = useState("RMS");
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger render={<Button icon={<CaretDownIcon />}>{measurement}</Button>} />
      <DropdownMenu.Content>
        <DropdownMenu.Group>
          <DropdownMenu.Label>Readout</DropdownMenu.Label>
          {["RMS", "Peak voltage", "Mean voltage"].map((name) => (
            <DropdownMenu.Item
              key={name}
              icon={name === measurement ? <CheckIcon /> : undefined}
              onClick={() => setMeasurement(name)}
            >
              {name}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Group>
        <DropdownMenu.Separator />
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger>Precision</DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.RadioGroup defaultValue="2">
              {["1", "2", "3"].map((n) => (
                <DropdownMenu.RadioItem key={n} value={n}>
                  {n} digits
                  <DropdownMenu.RadioItemIndicator />
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

export function Details() {
  return (
    <Popover.Root>
      <Popover.Trigger render={<Button icon={InfoIcon}>RMS voltage</Button>} />
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup className="rms">
            <Popover.Arrow />
            <Popover.Title>Root mean square</Popover.Title>
            <Popover.Description>For a sine wave, divide the peak voltage by √2.</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function Modal() {
  const [saved, setSaved] = useState(false);
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>{saved ? "Saved trace" : "Save trace"}</Button>} />
      <Dialog size="sm" className="sample-dialog">
        <Dialog.Title>Save trace</Dialog.Title>
        <Dialog.Description>
          Keep a copy of the current channel settings for this session?
        </Dialog.Description>
        <div className="row">
          <Dialog.Close render={<Button />}>Cancel</Dialog.Close>
          <Dialog.Close render={<Button variant="primary" onClick={() => setSaved(true)} />}>
            Save
          </Dialog.Close>
        </div>
      </Dialog>
    </Dialog.Root>
  );
}

export function InspectCapture() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [unit, setUnit] = useState("V");
  return (
    <>
      <Button onClick={() => setOpen(true)}>Inspect capture</Button>
      <OscilloscopeDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setEditing(false);
        }}
        width={editing ? 384 : 960}
        title={editing ? "Display units" : "Capture results"}
        titleActions={
          !editing && (
            <Button size="sm" onClick={() => setEditing(true)}>
              Units…
            </Button>
          )
        }
      >
        <div hidden={editing}>
          <Results millivolts={unit === "mV"} />
        </div>
        {editing && (
          <div className="stack">
            <Select
              className="fluid"
              label="Voltage"
              items={{ V: "Volts", mV: "Millivolts" }}
              value={unit}
              onValueChange={(value) => {
                if (value) setUnit(value);
              }}
            />
            <Button className="fluid" onClick={() => setEditing(false)}>
              Back to results
            </Button>
          </div>
        )}
      </OscilloscopeDialog>
    </>
  );
}

export function AboutPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="row">
      <Button onClick={() => setOpen(true)}>About Oscilloscope</Button>
      <Button
        aria-label="Open About Oscilloscope"
        title="About Oscilloscope"
        shape="square"
        onClick={() => setOpen(true)}
      >
        <QuestionIcon size={16} aria-hidden />
      </Button>
      <AboutDialog
        open={open}
        onClose={() => setOpen(false)}
        title="About Oscilloscope"
        logo={
          <svg
            viewBox="0 0 216 108"
            width={216}
            height={108}
            className="osc-about-logo"
            role="img"
            aria-label="Oscilloscope"
          >
            <rect width="216" height="108" fill="#000000" />
            <g stroke="#2a3548" strokeWidth="1" shapeRendering="crispEdges">
              <path d="M0 27H216M0 54H216M0 81H216M36 0V108M72 0V108M108 0V108M144 0V108M180 0V108" />
            </g>
            <path
              d="M8 54 C 24 14, 42 14, 58 54 S 92 94, 108 54 S 142 14, 158 54 S 192 94, 208 54"
              fill="none"
              stroke="#69ccff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M8 66 C 30 34, 54 34, 76 66 S 122 86, 144 50 S 186 22, 208 56"
              fill="none"
              stroke="#ff751f"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        }
        license={
          <a href="https://github.com/elithrar/oscilloscope" rel="noreferrer">
            BSD-3-Clause license
          </a>
        }
        description="Oscilloscope is a Kumo theme for technical, data-first websites."
        credit={
          <>
            Built by{" "}
            <a href="https://twitter.com/elithrar" rel="noreferrer">
              Matt Silverlock
            </a>
            .
          </>
        }
      />
    </div>
  );
}

export function Setup() {
  const [grid, setGrid] = useState(true);
  const [cursor, setCursor] = useState(true);
  return (
    <LayerDialog.Root>
      <LayerDialog.Trigger render={<Button>Display settings</Button>} />
      <LayerDialog.Content>
        <LayerDialog.Title>Display settings</LayerDialog.Title>
        <LayerDialog.Description>Channel A</LayerDialog.Description>
        <LayerDialog.Body>
          <div className="stack">
            <Switch label="Minor grid" checked={grid} onCheckedChange={setGrid} />
            <Switch label="Cursor" checked={cursor} onCheckedChange={setCursor} />
            <div className={cn("mini-screen osc-display", grid && "graticule")}>{cursor && <i />}</div>
          </div>
        </LayerDialog.Body>
      </LayerDialog.Content>
    </LayerDialog.Root>
  );
}
export function Remove() {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  return (
    <>
      {deleted ? (
        <Button onClick={() => setDeleted(false)}>Restore example</Button>
      ) : (
        <Button variant="secondary-destructive" icon={TrashIcon} onClick={() => setOpen(true)}>
          Delete preset
        </Button>
      )}
      <DeleteResource
        open={open}
        onOpenChange={setOpen}
        resourceName="demo"
        resourceType="preset"
        onDelete={() => {
          setDeleted(true);
          setOpen(false);
        }}
      />
    </>
  );
}
export function Notices() {
  const toast = useKumoToastManager();
  return (
    <div className="row">
      {(["success", "warning", "error", "info", "default"] as const).map((variant) => (
        <Button
          size="sm"
          key={variant}
          onClick={() =>
            toast.add({
              variant,
              title: {
                success: "Trace saved",
                warning: "Signal clipped",
                error: "No probe",
                info: "Trigger armed",
                default: "Channel A",
              }[variant],
              description: "Bench run 04",
              timeout: 4500,
            })
          }
        >
          {variant}
        </Button>
      ))}
    </div>
  );
}
export function Hint() {
  return (
    <Tooltip
      content="Time between two rising edges."
      render={<Button variant="outline">Period</Button>}
    />
  );
}
