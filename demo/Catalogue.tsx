import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from "react";
import { Button, CommandPalette, Select, Sidebar, Toasty } from "@cloudflare/kumo";
import { MagnifyingGlassIcon, WaveSineIcon, PlugsConnectedIcon, GaugeIcon } from "@phosphor-icons/react";
import { Keys, Sizes, Scale, Sliders, Radios, Switches, Channels, Trim } from "./Controls";
import {
  Entry,
  Fields,
  Secret,
  Notes,
  Tags,
  Group,
  Selectors,
  Completion,
  ProbeList,
  Calendar,
  DateWindow,
} from "./Inputs";
import {
  AboutPanel,
  Actions,
  Details,
  Modal,
  Setup,
  InspectCapture,
  Hint,
  Notices,
  Remove,
} from "./Overlays";
import { Flags, Messages, Levels, Pending, Blank, Type } from "./Feedback";
import { Trail, TabStyles, Pages, Contents, ViewChoice } from "./Navigation";
import {
  Results,
  Card,
  Layout,
  Diagram,
  Copy,
  Source,
  Highlighted,
  PierreCode,
  Disclosure,
} from "./Data";
import { WaveformExamples } from "./Waveform";
import { createChartTheme, type ChartColors } from "oscilloscope/charts";
import { phosphor, red } from "./palettes";
import { LoadBoundary } from "./LoadBoundary";

// Reserve the plot and footer while a deep link waits for the engine.
function lazyPlot(
  load: () => Promise<{ default: ComponentType<{ height: number } & ChartColors> }>,
  height: number,
  footer?: "chart-legend" | "station",
) {
  const Plot = lazy(load);
  return function Display(colors: ChartColors) {
    return (
      <Suspense
        fallback={
          <div {...createChartTheme(colors).display}>
            <div className="pending" style={{ height }}>
              Loading…
            </div>
            {footer && <div className={footer} />}
          </div>
        }
      >
        <Plot height={height} {...colors} />
      </Suspense>
    );
  };
}

const History = lazyPlot(
  async () => ({ default: (await import("./Charts")).History }),
  245,
  "chart-legend",
);
const Waveform = lazyPlot(async () => ({ default: (await import("./Charts")).Waveform }), 226);
const Amplitudes = lazyPlot(async () => ({ default: (await import("./Charts")).Amplitudes }), 226);
const Distribution = lazyPlot(async () => ({ default: (await import("./Charts")).Distribution }), 222);
const Locations = lazyPlot(async () => ({ default: (await import("./Maps")).Locations }), 250);
const Countries = lazyPlot(async () => ({ default: (await import("./Maps")).Countries }), 250);
const Earth = lazyPlot(async () => ({ default: (await import("./Maps")).Earth }), 300, "station");

function ColorDisplays() {
  return (
    <div className="chart-pair">
      <figure>
        <figcaption>
          Green on black <span>CH 1 · V / ms</span>
        </figcaption>
        <Waveform {...phosphor} />
      </figure>
      <figure>
        <figcaption>
          White on red <span>Peak voltage / V</span>
        </figcaption>
        <Amplitudes {...red} />
      </figure>
    </div>
  );
}

type Page = {
  id: string;
  label: string;
  examples: [names: string, contents: ComponentType, wide?: boolean][];
};
const pages: Page[] = [
  {
    id: "controls",
    label: "Controls",
    examples: [
      ["Button", Keys, true],
      ["RefreshButton LinkButton", Sizes],
      ["ButtonGroup", Scale],
      ["Checkbox", Channels],
      ["Switch", Switches],
      ["Radio", Radios],
      ["Slider", Sliders],
      ["Toolbar", Trim, true],
    ],
  },
  {
    id: "inputs",
    label: "Inputs",
    examples: [
      ["Input", Entry],
      ["InputGroup", Group],
      ["Field Label", Fields],
      ["InputArea Textarea", Notes],
      ["TagInput", Tags],
      ["SensitiveInput", Secret],
      ["OscilloscopeWaveform", WaveformExamples, true],
    ],
  },
  {
    id: "pickers",
    label: "Pickers",
    examples: [
      ["Select", Selectors],
      ["Combobox", ProbeList],
      ["Autocomplete", Completion, true],
      ["DatePicker", Calendar],
      ["DateRangePicker", DateWindow],
    ],
  },
  {
    id: "overlays",
    label: "Overlays",
    examples: [
      ["DropdownMenu", Actions],
      ["Popover", Details],
      ["Dialog", Modal],
      ["LayerDialog", Setup],
      ["OscilloscopeDialog", InspectCapture],
      ["OscilloscopeAboutDialog", AboutPanel],
      ["Tooltip", Hint],
      ["DeleteResource", Remove],
      ["Toasty Toast", Notices, true],
      ["CommandPalette", Find, true],
    ],
  },
  {
    id: "navigation",
    label: "Navigation",
    examples: [
      ["Breadcrumbs Link", Trail],
      ["MenuBar", ViewChoice],
      ["Tabs", TabStyles],
      ["TableOfContents", Contents],
      ["Pagination", Pages, true],
      ["Sidebar", MiniSidebar, true],
    ],
  },
  {
    id: "feedback",
    label: "Feedback",
    examples: [
      ["Badge", Flags, true],
      ["Banner", Messages, true],
      ["Meter", Levels],
      ["Loader SkeletonLine", Pending],
      ["Empty", Blank, true],
    ],
  },
  {
    id: "data",
    label: "Layout & data",
    examples: [
      ["Table", Results, true],
      ["Grid GridItem Surface", Layout],
      ["LayerCard", Card],
      ["Collapsible", Disclosure, true],
      ["Flow", Diagram, true],
    ],
  },
  {
    id: "type",
    label: "Text & code",
    examples: [
      ["Text", Type],
      ["ClipboardText InlineCopyText", Copy],
      ["Code CodeBlock", Source, true],
      ["CodeHighlighted", Highlighted, true],
      ["OscilloscopeCodeBlock", PierreCode, true],
    ],
  },
  {
    id: "charts",
    label: "Charts",
    examples: [
      ["TimeseriesChart ChartLegend", History, true],
      ["Chart", ColorDisplays, true],
      ["SankeyChart", Distribution, true],
    ],
  },
  {
    id: "maps",
    label: "Maps",
    examples: [
      ["GlobeMap", Earth, true],
      ["BubbleMap", Locations],
      ["ChoroplethMap", Countries],
    ],
  },
];

const index = pages.flatMap((page) =>
  page.examples.flatMap(([names]) => names.split(" ").map((name) => ({ name, page }))),
);

function MiniSidebar() {
  const [item, pick] = useState("Input");
  return (
    <Sidebar.Provider
      contained
      mobileBreakpoint={0}
      defaultWidth={174}
      minWidth={128}
      resizable
      className="rail-demo"
    >
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Channel A</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuButton
                icon={WaveSineIcon}
                tooltip="Input"
                active={item === "Input"}
                onClick={() => pick("Input")}
              >
                Input
              </Sidebar.MenuButton>
              <Sidebar.MenuButton
                icon={PlugsConnectedIcon}
                tooltip="Coupling"
                active={item === "Coupling"}
                onClick={() => pick("Coupling")}
              >
                Coupling
              </Sidebar.MenuButton>
              <Sidebar.MenuButton
                icon={GaugeIcon}
                tooltip="Limit"
                active={item === "Limit"}
                onClick={() => pick("Limit")}
              >
                Limit
              </Sidebar.MenuButton>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>
          <Sidebar.Trigger />
        </Sidebar.Footer>
      </Sidebar>
      <output>{item === "Input" ? "1 MΩ" : item === "Coupling" ? "DC" : "20 MHz"}</output>
    </Sidebar.Provider>
  );
}

function Find({ shortcut = false }: { shortcut?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!shortcut) return;
    function launch(e: KeyboardEvent) {
      if (!e.isComposing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!open) {
          const active = document.activeElement;
          returnTo.current =
            active instanceof HTMLElement && active !== document.body ? active : trigger.current;
        }
        setOpen(!open);
      }
    }
    window.addEventListener("keydown", launch);
    return () => window.removeEventListener("keydown", launch);
  }, [shortcut, open]);
  function choose(hit: (typeof index)[number]) {
    const hash = "#components/" + hit.page.id + "/" + hit.name;
    // A new route takes focus itself. The current hash won't fire hashchange.
    returnTo.current =
      location.hash === hash
        ? document.querySelector<HTMLElement>(`[data-examples~="${hit.name}"]`)
        : null;
    setOpen(false);
    setQuery("");
    window.location.assign(hash);
  }
  return (
    <>
      <Button
        size="sm"
        icon={MagnifyingGlassIcon}
        aria-label={shortcut ? "Find component" : "Open palette"}
        ref={trigger}
        onClick={(event) => {
          returnTo.current = event.currentTarget;
          setOpen(true);
        }}
      >
        {shortcut ? (
          <span>
            Find <kbd>⌘ K</kbd>
          </span>
        ) : (
          "Open palette"
        )}
      </Button>
      <CommandPalette.Root
        open={open}
        onOpenChange={setOpen}
        finalFocus={() => {
          const target = returnTo.current;
          // Kumo restores focus without scrolling. A repeated result can be offscreen.
          if (target?.hasAttribute("data-examples")) target.scrollIntoView({ block: "center" });
          return target ?? false;
        }}
        items={index.filter((entry) => entry.name.toLowerCase().includes(query.toLowerCase().trim()))}
        itemToStringValue={(hit) => hit.name}
        value={query}
        onValueChange={setQuery}
        onSelect={choose}
      >
        <CommandPalette.Input
          aria-label="Component name"
          placeholder="Find a component"
          autoComplete="off"
        />
        <CommandPalette.List>
          <CommandPalette.Results>
            {(hit: (typeof index)[number]) => (
              <CommandPalette.Item key={hit.name} value={hit} onClick={() => choose(hit)}>
                {hit.name}
                <small>{hit.page.label}</small>
              </CommandPalette.Item>
            )}
          </CommandPalette.Results>
          <CommandPalette.Empty>No matching component</CommandPalette.Empty>
        </CommandPalette.List>
      </CommandPalette.Root>
    </>
  );
}
export default function Catalogue({ route }: { route: string }) {
  const [, group, target] = route.split("/");
  const current = pages.find((p) => p.id === group) ?? pages[0];
  useEffect(() => {
    if (!target) return;
    const sample = Array.from(document.querySelectorAll<HTMLElement>("[data-examples]")).find((el) =>
      el.dataset.examples?.split(" ").includes(target),
    );
    sample?.focus({ preventScroll: true });
    sample?.scrollIntoView({ block: "center" });
  }, [route, target]);
  if (!current) return null;
  return (
    <Toasty>
      <div className="catalogue">
        <div className="rail">
          <Find shortcut />
          <nav aria-label="Component groups">
            {pages.map((p) => (
              <a
                href={"#components/" + p.id}
                aria-current={p === current ? "page" : undefined}
                key={p.id}
              >
                {p.label}
              </a>
            ))}
          </nav>
          <div className="mobile-group">
            <Select
              size="sm"
              aria-label="Component group"
              value={current.id}
              items={pages.map((p) => ({ value: p.id, label: p.label }))}
              onValueChange={(v) => {
                if (v) window.location.assign("#components/" + v);
              }}
            />
          </div>
        </div>
        <LoadBoundary key={current.id} name={current.label}>
          <section className="sheet" aria-label={current.label}>
            {current.examples.map(([names, Example, wide]) => (
              <article
                key={names}
                data-examples={names}
                className={wide ? "wide" : undefined}
                tabIndex={-1}
              >
                <h2>
                  {names.split(" ").map((name) => (
                    <a href={"#components/" + current.id + "/" + name} key={name}>
                      {name.replace(/([a-z])([A-Z])/g, "$1 $2")}
                    </a>
                  ))}
                </h2>
                <Example />
              </article>
            ))}
          </section>
        </LoadBoundary>
      </div>
    </Toasty>
  );
}
