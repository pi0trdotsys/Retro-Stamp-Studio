import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { AppUpdateCard, AppUpdateDialog } from "@/components/app-update";
import { StudioBadge } from "@/components/studio-badge";
import { Index } from "@/routes/index";
import { Toaster } from "@/components/ui/sonner";
import "@/styles.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root element missing from apk/index.html");

createRoot(rootEl).render(
  <StrictMode>
    <Index />
    {/* Tylko aplikacja na Androida: strona internetowa aktualizuje się sama. */}
    <footer
      className="mx-auto max-w-md bg-background px-4 font-mono"
      style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
    >
      <AppUpdateCard polish />
      <StudioBadge className="text-cam-dim" />
    </footer>
    <AppUpdateDialog polish />
    <Toaster position="bottom-center" richColors />
  </StrictMode>,
);
