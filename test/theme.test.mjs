import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chart, traces, withOscilloscope } from "oscilloscope/charts";
import { harmonics, nearestPeak, reference, rms, shapes, voltage } from "../demo/signals.ts";

const read = (url) => readFileSync(url, "utf8");
const pkg = JSON.parse(read(new URL("../package.json", import.meta.url)));
const kumo = new URL(import.meta.resolve("@cloudflare/kumo/package.json"));

test("both CSS entries resolve and the theme overrides every Kumo color token", () => {
  assert.equal(JSON.parse(read(kumo)).version, pkg.peerDependencies["@cloudflare/kumo"]);
  const names = (css) => new Set(Array.from(css.matchAll(/(--[\w-]+-kumo-[\w-]+)\s*:/g), (m) => m[1]));
  const upstream = names(
    read(new URL("dist/styles/theme-kumo.css", kumo)) +
      read(new URL("dist/styles/kumo-binding.css", kumo)),
  );
  const tokens = names(read(new URL("../theme/tokens.css", import.meta.url)));
  assert.ok(upstream.size > 0);
  assert.deepEqual([...upstream.difference(tokens)], []);
  const standalone = read(new URL(import.meta.resolve("oscilloscope/styles.css")));
  assert.match(standalone, /@cloudflare\/kumo\/styles\/standalone/);
  assert.match(standalone, /theme\.css/);
  const theme = read(new URL(import.meta.resolve("oscilloscope/theme.css")));
  assert.doesNotMatch(theme, /standalone/);
});

test("the chart module applies a local ECharts theme and preserves the caller's init options", () => {
  const options = { renderer: "svg", devicePixelRatio: 2 };
  const instance = {};
  const el = {};
  const calls = [];
  const original = Object.freeze({
    init(...args) {
      calls.push(args);
      return instance;
    },
    use: () => {},
  });
  const themed = withOscilloscope(original);
  assert.notEqual(original.init, themed.init);
  assert.equal(themed.use, original.use);
  assert.equal(themed.init(el, "dark", options), instance);
  const [[target, theme, opts]] = calls;
  assert.equal(target, el);
  assert.equal(opts, options);
  assert.equal(theme.textStyle.fontFamily, chart.textStyle.fontFamily);
  assert.equal(theme.backgroundColor, "transparent");
  assert.equal(theme.animation, false);
  assert.ok(reference.every((c) => /^#[0-9a-f]{6}$/i.test(traces[c.id])));
  assert.equal(new Set(traces).size, traces.length);
});

for (const wave of shapes) {
  test(wave + " voltage is periodic, bounded and agrees with its RMS reading", () => {
    const c = { ...reference[0], wave, phase: -37 };
    const period = 1000 / c.frequency;
    const samples = Array.from({ length: 24000 }, (_, i) => voltage(c, (period * i) / 24000));
    assert.ok(samples.every((x) => Math.abs(x) <= c.amplitude));
    const measured = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
    assert.ok(Math.abs(measured - rms(c)) < 0.0001);
    assert.ok(Math.abs(voltage(c, 0) - voltage(c, period)) < 1e-9);
  });
}

test("frequency readout follows only the nearest in-range harmonic", () => {
  const base = { ...reference[0], frequency: 100, amplitude: 1 };
  const peaks = (wave) => harmonics({ ...base, wave }, 400);
  assert.deepEqual(peaks("Sine"), [{ hz: 100, peak: 1 }]);
  assert.deepEqual(
    peaks("Triangle").map((p) => p.hz),
    [100, 300],
  );
  assert.deepEqual(
    peaks("Square").map((p) => p.peak),
    [4 / Math.PI, 4 / (3 * Math.PI)],
  );
  assert.deepEqual(
    peaks("Saw").map((p) => p.hz),
    [100, 200, 300, 400],
  );
  assert.deepEqual(harmonics({ ...base, frequency: 0 }, 400), []);
  const lines = [{ hz: 50 }, { hz: 52 }, { hz: 51 }];
  assert.equal(nearestPeak(lines, 50, 3), 50);
  assert.equal(nearestPeak(lines, 51.3, 3), 51);
  assert.equal(nearestPeak(lines, 48, 1), 48);
  assert.equal(nearestPeak([], 40, 1), 40);
});
