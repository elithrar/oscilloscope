# Dialogs (`oscilloscope/dialog`)

Oscilloscope ships two controlled modal components built on the native `<dialog>` element with Kumo portal scoping, heading focus management, and backdrop drag guards:

- `Dialog` — scrollable inspector modal with a fixed header bar and optional `titleActions`.
- `AboutDialog` — System OS-style About modal with a beveled dark logo plate and centered license, description, and credit lines.

## `AboutDialog`

```tsx
import { useState } from "react";
import { Button } from "@cloudflare/kumo";
import { AboutDialog } from "oscilloscope/dialog";
import "oscilloscope/styles.css";

export function AboutTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>About Weir</Button>
      <AboutDialog
        open={open}
        onClose={() => setOpen(false)}
        title="About Weir"
        logo={
          <img src="/weir-logo.svg" alt="weir" className="osc-about-logo" width={216} height={108} />
        }
        license={
          <a href="https://github.com/elithrar/weir" rel="noreferrer">
            BSD-3-Clause license
          </a>
        }
        description="weir is an LLM gateway designed to be self-hosted and is built to be agent-friendly."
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
    </>
  );
}
```

### Props (`AboutDialog`)

`AboutDialog` accepts all `DialogProps` (except `children`, which is optional and appended inside `.osc-about-lines`), plus:

| Prop              | Type                               | Default   | Description                                                                 |
| ----------------- | ---------------------------------- | --------- | --------------------------------------------------------------------------- |
| `logo`            | `ReactNode`                        | —         | Wordmark, SVG, or image rendered inside `.osc-about-logo-plate`.            |
| `version`         | `ReactNode`                        | —         | Optional version or build label shown above the info lines.                 |
| `license`         | `ReactNode`                        | —         | License notice or link.                                                     |
| `description`     | `ReactNode`                        | —         | Short summary describing the application or tool.                           |
| `credit`          | `ReactNode`                        | —         | Author or maintainer attribution line.                                      |
| `children`        | `ReactNode`                        | —         | Additional centered lines or controls rendered below the structured fields. |
| `plateBackground` | `CSSProperties["backgroundColor"]` | `#000000` | Overrides `--osc-about-plate-bg` for the logo plate surface.                |
| `showPlate`       | `boolean`                          | `true`    | Wraps `logo` in the beveled `.osc-about-logo-plate` frame when `true`.      |

### Static / Astro HTML

Static sites importing `oscilloscope/theme.css` can use the same CSS classes directly without React:

```html
<dialog id="osc-about-dialog" class="osc-dialog osc-about-dialog" aria-labelledby="osc-about-title">
  <div class="osc-dialog-header">
    <h2 id="osc-about-title" tabindex="-1">About Weir</h2>
    <button type="button" class="osc-dialog-close" aria-label="Close">×</button>
  </div>
  <div class="osc-dialog-body osc-about-body">
    <div class="osc-about-logo-plate">
      <img src="/weir-logo.svg" alt="weir" class="osc-about-logo" width="216" height="108" />
    </div>
    <div class="osc-about-lines">
      <p><a href="https://github.com/elithrar/weir" rel="noreferrer">BSD-3-Clause license</a></p>
      <p>weir is an LLM gateway designed to be self-hosted and is built to be agent-friendly.</p>
      <p>Built by <a href="https://twitter.com/elithrar" rel="noreferrer">Matt Silverlock</a>.</p>
    </div>
  </div>
</dialog>
```

Override `--osc-about-plate-bg` on `.osc-about-dialog` or `.osc-about-logo-plate` to change the logo plate background.
