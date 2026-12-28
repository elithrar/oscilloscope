import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, LinkButton } from "@cloudflare/kumo/components/button";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { Tooltip, TooltipProvider } from "@cloudflare/kumo/components/tooltip";
import { GithubLogoIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Instrument } from "./Instrument";
import { LoadBoundary } from "./LoadBoundary";
import "oscilloscope/styles.css";
import "./demo.css";
// Loading the shell styles together avoids a zero-width pass on first navigation in WebKit.
import "./catalogue.css";

const Catalogue = lazy(() => import("./Catalogue"));
const repository = "https://github.com/elithrar/oscilloscope";
function App() {
  const [route, setRoute] = useState(location.hash);
  const [dark, setDark] = useState(document.documentElement.dataset.mode === "dark");
  const catalogue = route.startsWith("#components");
  // A catalogue deep link doesn't need a plot. After the first visit, keep edits on Back.
  const [visitedInstrument, setVisitedInstrument] = useState(!catalogue);
  useEffect(() => {
    function navigate() {
      if (!location.hash.startsWith("#components")) setVisitedInstrument(true);
      setRoute(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const toggle = () => {
    const mode = dark ? "light" : "dark";
    document.documentElement.dataset.mode = mode;
    setDark(!dark);
    try {
      localStorage.setItem("osc-mode", mode);
    } catch {
      /* Session-only when storage is unavailable. */
    }
  };
  return (
    <TooltipProvider>
      <main className="case">
        <header className="mast">
          <h1>
            <a href="#instrument">Oscilloscope</a>
            <span>Kumo theme</span>
          </h1>
          <div className="rule" />
          <Tabs
            aria-label="View"
            variant="segmented"
            size="sm"
            tabs={[
              { value: "instrument", label: "Instrument" },
              { value: "components", label: "Components" },
            ]}
            value={catalogue ? "components" : "instrument"}
            onValueChange={(value) => {
              window.location.assign("#" + value);
            }}
          />
          <div className="utilities">
            <Tooltip
              content={dark ? "Light mode" : "Dark mode"}
              render={
                <Button
                  size="sm"
                  aria-label={dark ? "Light mode" : "Dark mode"}
                  shape="square"
                  onClick={toggle}
                />
              }
            >
              {dark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </Tooltip>
            <Tooltip
              content="Install from GitHub"
              render={
                <LinkButton
                  variant="secondary"
                  shape="square"
                  aria-label="Install from GitHub"
                  size="sm"
                  href={repository + "#install"}
                />
              }
            >
              <GithubLogoIcon size={17} />
            </Tooltip>
          </div>
        </header>
        {visitedInstrument && (
          <section hidden={catalogue} aria-label="Instrument">
            <Instrument />
          </section>
        )}
        {catalogue && (
          <LoadBoundary name="the catalogue">
            <Suspense fallback={<p className="pending">Loading components…</p>}>
              <Catalogue route={route} />
            </Suspense>
          </LoadBoundary>
        )}
      </main>
    </TooltipProvider>
  );
}
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
