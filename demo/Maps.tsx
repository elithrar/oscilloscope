import { useState } from "react";
import { BubbleMap, ChoroplethMap, GlobeMap, type MapGeoJson } from "@cloudflare/kumo/components/chart";
import type { Position } from "geojson";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import { bubbles, globe, regions } from "oscilloscope/charts";
import { engine } from "./engine";

const geography = feature(world, world.objects.countries);
// The 110m atlas has vertices on the date line, but Fiji and Russia each
// contain continuous outer rings spanning both sides. Split those rings
// before handing them to the planar ECharts renderer.
function splitRing(polygon: Position[][]) {
  const [ring] = polygon;
  if (!ring || polygon.length !== 1 || !ring.some(([x]) => x === 180 || x === -180)) return [polygon];
  return [-1, 1].map((side) => {
    const points = ring.flatMap(([x, y]) => {
      if (x === undefined || y === undefined) return [];
      if (Math.abs(x) === 180) return [[180 * side, y]];
      return x * side > 0 ? [[x, y]] : [];
    });
    const first = points[0];
    const last = points.at(-1);
    if (first && (first[0] !== last?.[0] || first[1] !== last?.[1])) points.push(first);
    return [points];
  });
}
const geoJson: MapGeoJson = {
  type: "FeatureCollection",
  features: geography.features
    .filter((f) => f.properties?.name !== "Antarctica")
    .map(({ geometry, properties }) => ({
      type: "Feature",
      properties,
      geometry:
        geometry.type === "MultiPolygon"
          ? { ...geometry, coordinates: geometry.coordinates.flatMap(splitRing) }
          : geometry,
    })),
};

const stations = [
  { name: "Seattle", longitude: -122.33, latitude: 47.61, count: 64 },
  { name: "New York", longitude: -74.01, latitude: 40.71, count: 46 },
  { name: "São Paulo", longitude: -46.63, latitude: -23.55, count: 24 },
  { name: "Paris", longitude: 2.35, latitude: 48.86, count: 52 },
  { name: "Nairobi", longitude: 36.82, latitude: -1.29, count: 12 },
  { name: "Tokyo", longitude: 139.69, latitude: 35.68, count: 32 },
  { name: "Sydney", longitude: 151.21, latitude: -33.87, count: 21 },
];

const sampleCount = stations.reduce((sum, station) => sum + station.count, 0);

const samples = geoJson.features.map((f, i) => ({
  name: String(f.properties?.name),
  count: (i * 43 + 5) % 100,
}));

export function Locations({ height }: { height: number }) {
  return (
    <figure className="osc-display" aria-label="Sample counts from seven example stations">
      <BubbleMap
        {...bubbles}
        echarts={engine}
        geoJson={geoJson}
        height={height}
        data={stations}
        lng="longitude"
        lat="latitude"
        value="count"
        name="name"
        minRadius={3}
        maxRadius={9}
      />
    </figure>
  );
}
export function Countries({ height }: { height: number }) {
  return (
    <figure className="osc-display" aria-label="Example sample counts by country">
      <ChoroplethMap
        {...regions}
        echarts={engine}
        geoJson={geoJson}
        height={height}
        data={samples}
        name="name"
        value="count"
        showLegend={false}
      />
    </figure>
  );
}
export function Earth({ height }: { height: number }) {
  const [selected, setSelected] = useState<string>();
  const station = stations.find((s) => s.name === selected);
  return (
    <div className="osc-display">
      <GlobeMap
        {...globe}
        height={height}
        markers={stations}
        defaultRotation={[30, -22, 0]}
        onMarkerClick={(marker) => setSelected(marker.name)}
        onUserRotationChange={() => setSelected(undefined)}
      />
      <output className="station">
        <span>{station?.name ?? `${stations.length} stations`}</span>{" "}
        <span>{station?.count ?? sampleCount} samples</span>
      </output>
      {/* Interactive GlobeMap only exposes markers on the visible hemisphere. */}
      <ul className="sr-only" aria-label="All stations">
        {stations.map(({ name, latitude, longitude, count }) => (
          <li key={name}>
            {name} ({latitude}, {longitude}) · {count} samples
          </li>
        ))}
      </ul>
    </div>
  );
}
