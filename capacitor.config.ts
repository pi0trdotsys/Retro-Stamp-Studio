import type { CapacitorConfig } from "@capacitor/cli";

// Points at the static, client-only bundle produced by `npm run build:apk:web`
// (see apk/vite.config.ts) — NOT the TanStack Start/nitro output, which needs
// a live server and can't run inside a WebView.
const config: CapacitorConfig = {
  appId: "com.lumadateback.app",
  appName: "LUMA dateback",
  webDir: ".output-apk",
  // The colour of the page: without it the web view is white until the first paint.
  backgroundColor: "#0A0704",
  plugins: {
    // The app is always dark, so the clock and icons stay white also when the phone is in light mode.
    // The hint: the page draws under the system bars (viewport-fit=cover). Until Capacitor finds that out it pads
    // the whole window, and the logo on the splash screen jumps by the height of the navigation bar.
    SystemBars: { style: "DARK", initialViewportFitValueHint: "cover" },
  },
};

export default config;
