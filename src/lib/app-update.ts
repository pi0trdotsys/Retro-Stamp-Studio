// Updates from inside the Android app. The native part (AppUpdater.java) finds a newer GitHub release, downloads,
// checks and installs it; this file only passes its state to React. On the web there is nothing to update.
import { useCallback, useEffect, useState } from "react";
import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export type UpdatePhase =
  "idle" | "checking" | "up_to_date" | "available" | "downloading" | "installing" | "failed";

export interface UpdateRelease {
  /** "Wersja 1.4.0 · 24.12.2026" */
  title: string;
  version: string;
  /** All changes of this version; empty when its author described none. */
  lines: { kind: "heading" | "item" | "text"; text: string }[];
}

interface UpdateProgress {
  phase: UpdatePhase;
  /** The version on offer, or "". */
  version: string;
  /** 0 to 100 while downloading, -1 when unknown. */
  percent: number;
  /** One sentence about the current state, or "". */
  message: string;
}

export interface UpdateState extends UpdateProgress {
  installed: string;
  /** The app should show the new version by itself now. */
  offer: boolean;
  /** What Android will ask on the first update, or "". */
  hint: string;
  /** Every version newer than the installed one, newest first. */
  changes: UpdateRelease[];
  /** Changes to show once after an update. */
  news: UpdateRelease[];
  history: UpdateRelease[];
}

interface AppUpdatePlugin {
  get(options: { polish: boolean }): Promise<UpdateState>;
  check(): Promise<void>;
  update(): Promise<void>;
  later(): Promise<void>;
  newsSeen(): Promise<void>;
  addListener(
    event: "state",
    listener: (progress: UpdateProgress) => void,
  ): Promise<PluginListenerHandle>;
}

const Native = registerPlugin<AppUpdatePlugin>("AppUpdate");

/** The state of updates, or null on the web and until the phone has answered. */
export function useAppUpdate(polish: boolean) {
  const [state, setState] = useState<UpdateState | null>(null);

  const refresh = useCallback(async () => {
    setState(await Native.get({ polish }));
  }, [polish]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let phase = "";
    const listener = Native.addListener("state", (progress) => {
      if (progress.phase !== phase) {
        phase = progress.phase;
        void refresh();
      } else {
        setState((previous) => previous && { ...previous, ...progress });
      }
    });
    void refresh();
    return () => void listener.then((handle) => handle.remove());
  }, [refresh]);

  return {
    state,
    check: () => void Native.check(),
    update: () => void Native.update(),
    later: () => void Native.later().then(refresh),
    newsSeen: () => void Native.newsSeen().then(refresh),
  };
}
