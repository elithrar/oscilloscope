import { useState } from "react";
import { Breadcrumbs, Link, MenuBar, Pagination, TableOfContents, Tabs } from "@cloudflare/kumo";
import { ChartBarIcon, ChartLineIcon, TableIcon } from "@phosphor-icons/react";

export function Trail() {
  return (
    <div className="stack">
      <Breadcrumbs>
        <Breadcrumbs.Link href="#instrument">Oscilloscope</Breadcrumbs.Link>
        <Breadcrumbs.Separator />
        <Breadcrumbs.Link href="#components">Components</Breadcrumbs.Link>
        <Breadcrumbs.Separator />
        <Breadcrumbs.Current>Navigation</Breadcrumbs.Current>
      </Breadcrumbs>
      <div className="row">
        <Link href="#instrument">View instrument</Link>
        <Link variant="current" href="#components/controls">
          Controls
        </Link>
        <Link variant="plain" href="#components/data">
          Data
        </Link>
      </div>
    </div>
  );
}

const tabs = ["Overview", "Channels", "Timing"].map((label) => ({ label, value: label }));
export function TabStyles() {
  const [tab, setTab] = useState("Channels");
  return (
    <div className="stack">
      <Tabs aria-label="Capture" tabs={tabs} value={tab} onValueChange={setTab} />
      <Tabs
        aria-label="Capture details"
        tabs={tabs}
        variant="underline"
        value={tab}
        onValueChange={setTab}
      />
      <output>
        {tab === "Overview" ? "Six channels" : tab === "Channels" ? "CH 1 • CH 2 • CH 3" : "1 ms/div"}
      </output>
    </div>
  );
}
export function ViewChoice() {
  const [view, setView] = useState(0);
  const names = ["Line", "Bars", "Table"];
  return (
    <div className="row">
      <MenuBar
        className="view-switch"
        isActive={view}
        options={[ChartLineIcon, ChartBarIcon, TableIcon].map((Icon, i) => ({
          icon: <Icon size={16} />,
          onClick: () => setView(i),
          tooltip: names[i] ?? "",
        }))}
      />
      <output>{names[view]}</output>
    </div>
  );
}
export function Pages() {
  const [page, setPage] = useState(2);
  return <Pagination page={page} setPage={setPage} perPage={12} totalCount={158} />;
}
export function Contents() {
  const active = location.hash.split("/")[3] ?? "Sampling";
  return (
    <div className="row">
      <TableOfContents>
        <TableOfContents.Title>Acquisition</TableOfContents.Title>
        <TableOfContents.List>
          {["Trigger", "Sampling", "Timing"].map((name) => (
            <TableOfContents.Item
              key={name}
              active={name === active}
              href={"#components/navigation/TableOfContents/" + name}
            >
              {name}
            </TableOfContents.Item>
          ))}
        </TableOfContents.List>
      </TableOfContents>
      <output>
        {active === "Trigger" ? "Rising edge" : active === "Sampling" ? "25 kS/s" : "10 ms"}
      </output>
    </div>
  );
}
