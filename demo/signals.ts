export const shapes = ["Sine", "Triangle", "Square", "Saw"] as const;
export type Wave = (typeof shapes)[number];

export interface Channel {
  id: number;
  enabled: boolean;
  wave: Wave;
  frequency: number;
  amplitude: number;
  phase: number;
}

export const reference: Channel[] = [
  { id: 0, enabled: true, wave: "Sine", frequency: 200, amplitude: 3.2, phase: 0 },
  { id: 1, enabled: true, wave: "Sine", frequency: 400, amplitude: 1.8, phase: 30 },
  { id: 2, enabled: true, wave: "Triangle", frequency: 100, amplitude: 2.4, phase: 90 },
  { id: 3, enabled: false, wave: "Square", frequency: 500, amplitude: 1.2, phase: 0 },
  { id: 4, enabled: false, wave: "Saw", frequency: 300, amplitude: 2, phase: 0 },
  { id: 5, enabled: false, wave: "Sine", frequency: 600, amplitude: 0.8, phase: 45 },
];

export function voltage(channel: Channel, milliseconds: number) {
  const cycle = (milliseconds * channel.frequency) / 1000 + channel.phase / 360;
  const angle = 2 * Math.PI * cycle;
  switch (channel.wave) {
    case "Sine":
      return channel.amplitude * Math.sin(angle);
    case "Triangle":
      return ((channel.amplitude * 2) / Math.PI) * Math.asin(Math.sin(angle));
    case "Square":
      return channel.amplitude * (cycle - Math.floor(cycle) < 0.5 ? 1 : -1);
    case "Saw":
      return channel.amplitude * 2 * (cycle - Math.floor(cycle + 0.5));
  }
}

export function rms({ wave, amplitude }: Channel) {
  if (wave === "Square") return amplitude;
  return amplitude / Math.sqrt(wave === "Sine" ? 2 : 3);
}

// Peak voltage of each harmonic of the ideal periodic signal, independent of the viewport.
export function harmonics({ wave, frequency, amplitude }: Channel, limit: number) {
  const spikes: { hz: number; peak: number }[] = [];
  if (!(frequency > 0) || !Number.isFinite(limit)) return spikes;
  for (let n = 1; n * frequency <= limit; n++) {
    if (wave !== "Saw" && n % 2 === 0) continue;
    const k = Math.PI * n;
    const factor =
      wave === "Square" ? 4 / k : wave === "Saw" ? 2 / k : wave === "Triangle" ? 8 / (k * k) : 1;
    spikes.push({ hz: frequency * n, peak: amplitude * factor });
    if (wave === "Sine") break;
  }
  return spikes;
}

export function nearestPeak(spikes: { hz: number }[], position: number, tolerance: number) {
  let picked = position;
  for (const { hz } of spikes) {
    const distance = Math.abs(position - hz);
    if (distance <= tolerance) {
      picked = hz;
      tolerance = distance;
    }
  }
  return picked;
}
