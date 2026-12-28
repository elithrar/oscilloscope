import {
  Badge,
  Banner,
  CloudflareLogo,
  Empty,
  Loader,
  Meter,
  PoweredByCloudflare,
  SkeletonLine,
  Text,
} from "@cloudflare/kumo";
import { InfoIcon, WarningIcon, WarningCircleIcon, WaveformIcon } from "@phosphor-icons/react";

export function Flags() {
  return (
    <div className="stack">
      <div className="row">
        {(
          [
            "primary",
            "secondary",
            "success",
            "info",
            "warning",
            "error",
            "destructive",
            "outline",
            "beta",
          ] as const
        ).map((variant) => (
          <Badge variant={variant} key={variant}>
            {variant}
          </Badge>
        ))}
      </div>
      <div className="row">
        {(["blue", "green", "orange", "red", "neutral", "teal", "teal-subtle", "purple"] as const).map(
          (variant) => (
            <Badge variant={variant} key={variant}>
              {variant}
            </Badge>
          ),
        )}
      </div>
      <div className="row">
        <Badge appearance="dot" variant="success">
          Synchronized
        </Badge>
        <Badge appearance="dot" variant="warning">
          Waiting
        </Badge>
        <Badge appearance="dot" variant="error">
          Lost
        </Badge>
        <Badge appearance="dot" variant="neutral">
          Idle
        </Badge>
      </div>
    </div>
  );
}

export function Messages() {
  return (
    <div className="stack compact">
      <Banner
        icon={<InfoIcon />}
        title="Single trigger"
        description="Acquisition stops after one event."
      />
      <Banner
        icon={<WarningIcon />}
        title="Clipping"
        description="Increase the vertical range."
        variant="alert"
      />
      <Banner
        icon={<WarningCircleIcon />}
        title="No signal"
        description="Check the probe connection."
        variant="error"
      />
      <Banner size="sm" variant="secondary" title="Channel B is off" />
    </div>
  );
}

export function Levels() {
  return (
    <div className="stack">
      <Meter label="Sample memory" value={68} />
      <Meter label="Gate" value={24} max={200} customValue="24 / 200 ms" />
    </div>
  );
}
export function Pending() {
  return (
    <div className="row">
      <Loader size="sm" />
      <Loader />
      <Loader size="lg" />
      <div className="stack compact grow-lines">
        <SkeletonLine />
        <SkeletonLine />
      </div>
    </div>
  );
}
export function Blank() {
  return (
    <Empty
      size="sm"
      title="No captures"
      description="Run the instrument to collect a trace."
      icon={<WaveformIcon size={28} />}
    />
  );
}
export function Type() {
  return (
    <div className="stack compact">
      <Text variant="heading" as="h3">
        Trigger level
      </Text>
      <Text>Channel A crosses 2.5 V on the rising edge.</Text>
      <Text variant="secondary" size="sm">
        Timebase 1 ms/div
      </Text>
      <Text variant="error">Input exceeds 4 V.</Text>
    </div>
  );
}
export function Logos() {
  return (
    <div className="row logos">
      <CloudflareLogo className="logotype" />
      <PoweredByCloudflare />
    </div>
  );
}
