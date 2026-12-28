import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "oscilloscope",
    compatibilityDate: "2026-12-27",
    domains: ["oscilloscope.questionable.services"],
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true, traces: { enabled: true } },
  },
});
