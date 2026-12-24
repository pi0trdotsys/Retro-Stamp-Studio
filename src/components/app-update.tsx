import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { openDone, useAppUpdate, type UpdateRelease, type UpdateState } from "@/lib/app-update";

const words = (polish: boolean) =>
  polish
    ? {
        title: "Aktualizacje",
        installed: "Masz wersję",
        newVersion: "Nowa wersja",
        news: "Co nowego w wersji",
        about: "Wszystkie zmiany od Twojej wersji.",
        none: "Autor nie opisał zmian w tej wersji.",
        check: "Sprawdź aktualizacje",
        update: "Zaktualizuj",
        again: "Spróbuj ponownie",
        later: "Później",
        history: "Historia zmian",
        notices: "Powiadamiaj o nowych wersjach",
        blocked:
          "Android nie pozwala teraz tej aplikacji na powiadomienia. Włącz przełącznik, żeby to zmienić.",
        askTitle: "Powiadomić o nowej wersji?",
        askText:
          "Aplikacja raz na dobę sama sprawdzi, czy jest nowa wersja, i pokaże powiadomienie z listą zmian. Sama niczego nie zainstaluje. Android zapyta teraz o zgodę na powiadomienia.",
        yes: "Powiadamiaj",
        no: "Nie teraz",
        hide: "Ukryj",
      }
    : {
        title: "Updates",
        installed: "You have version",
        newVersion: "New version",
        news: "What's new in version",
        about: "Everything that changed since your version.",
        none: "This version has no description of changes.",
        check: "Check for updates",
        update: "Update",
        again: "Try again",
        later: "Later",
        history: "Change history",
        notices: "Notify me about new versions",
        blocked:
          "Android does not let this app show notifications now. Turn the switch on to change that.",
        askTitle: "Notify you about new versions?",
        askText:
          "Once a day the app checks by itself for a new version and shows a notification with the changes. It installs nothing on its own. Android will now ask you to allow notifications.",
        yes: "Notify me",
        no: "Not now",
        hide: "Hide",
      };

const phoneInPolish = () =>
  typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("pl");

const working = (state: UpdateState) =>
  state.phase === "checking" || state.phase === "downloading" || state.phase === "installing";

/** All changes of all given versions. Nothing is cut off; the caller provides the scrolling. */
function Changes({ releases, none }: { releases: UpdateRelease[]; none: string }) {
  return (
    <div className="space-y-4 text-left text-sm">
      {releases.map((release) => (
        <section key={release.version}>
          <h3 className="font-semibold text-primary">{release.title}</h3>
          {release.lines.length === 0 && <p className="mt-1">{none}</p>}
          {release.lines.map((line, i) =>
            line.kind === "heading" ? (
              <h4 key={i} className="mt-2 font-semibold">
                {line.text}
              </h4>
            ) : line.kind === "item" ? (
              <p key={i} className="mt-1 flex gap-2">
                <span aria-hidden>•</span>
                <span className="min-w-0 break-words">{line.text}</span>
              </p>
            ) : (
              <p key={i} className="mt-1 break-words">
                {line.text}
              </p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}

function Status({ state }: { state: UpdateState }) {
  if (!state.message) return null;
  return (
    <div className="space-y-2" aria-live="polite">
      <p
        className={
          state.phase === "failed" ? "text-sm text-destructive" : "text-sm text-muted-foreground"
        }
      >
        {state.message}
      </p>
      {state.phase === "downloading" && state.percent >= 0 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary" style={{ width: `${state.percent}%` }} />
        </div>
      )}
    </div>
  );
}

/**
 * Put it once at the root: offers a new version by itself and, after an update, shows once what has changed. On screens
 * that must not be interrupted keep it with `quiet`: then it opens only when the user presses the notification.
 */
export function AppUpdateDialog({
  polish = phoneInPolish(),
  quiet = false,
}: {
  polish?: boolean;
  quiet?: boolean;
}) {
  const { state, update, later, newsSeen, answerNotices } = useAppUpdate(polish);
  const [open, setOpen] = useState(false);
  const w = words(polish);
  const offer = !quiet && !!state?.offer && state.news.length === 0;
  const asked = !!state?.open;

  useEffect(() => {
    if (offer) setOpen(true);
  }, [offer]);
  useEffect(() => {
    if (!asked) return;
    setOpen(true);
    openDone();
  }, [asked]);

  if (!state) return null;
  const news = !quiet && state.news.length > 0;
  if (!quiet && state.askNotices && !news && !open) {
    return (
      <Dialog open onOpenChange={(next) => !next && answerNotices(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{w.askTitle}</DialogTitle>
            <DialogDescription>{w.askText}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row justify-end gap-2">
            <Button variant="ghost" onClick={() => answerNotices(false)}>
              {w.no}
            </Button>
            <Button onClick={() => answerNotices(true)}>{w.yes}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  const close = () => {
    if (news) return newsSeen();
    if (!working(state)) later();
    setOpen(false);
  };
  return (
    <Dialog open={news || (open && state.version !== "")} onOpenChange={(next) => !next && close()}>
      <DialogContent className="flex max-h-[85dvh] flex-col">
        <DialogHeader>
          <DialogTitle>
            {news
              ? `${w.news} ${state.news[0]?.version ?? ""}`
              : `${w.newVersion} ${state.version}`}
          </DialogTitle>
          <DialogDescription className={news ? "sr-only" : undefined}>{w.about}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Changes releases={news ? state.news : state.changes} none={w.none} />
        </div>
        {!news && state.hint && <p className="text-xs text-muted-foreground">{state.hint}</p>}
        {!news && <Status state={state} />}
        <DialogFooter className="flex-row justify-end gap-2">
          {news ? (
            <Button onClick={close}>OK</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={close}>
                {working(state) ? w.hide : w.later}
              </Button>
              <Button
                onClick={update}
                disabled={state.phase === "downloading" || state.phase === "checking"}
              >
                {state.phase === "failed" ? w.again : w.update}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** For the settings screen. Shows nothing on the web. */
export function AppUpdateCard({ polish = phoneInPolish() }: { polish?: boolean }) {
  const { state, check, update, setNotices } = useAppUpdate(polish);
  const [past, setPast] = useState(false);
  const w = words(polish);
  if (!state) return null;
  const found = state.version !== "";
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4 text-card-foreground">
      <div>
        <h2 className="font-semibold">{w.title}</h2>
        <p className="text-sm text-muted-foreground">
          {w.installed} {state.installed}
        </p>
      </div>
      {found && (
        <>
          <p className="font-medium">
            {w.newVersion} {state.version}
          </p>
          <Changes releases={state.changes} none={w.none} />
          {state.hint && <p className="text-xs text-muted-foreground">{state.hint}</p>}
        </>
      )}
      <Status state={state} />
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={found ? update : check}
          disabled={state.phase === "downloading" || state.phase === "checking"}
        >
          {!found ? w.check : state.phase === "failed" ? w.again : w.update}
        </Button>
        {state.history.length > 0 && (
          <Button variant="ghost" onClick={() => setPast(!past)}>
            {past ? w.hide : w.history}
          </Button>
        )}
      </div>
      <label className="flex items-center justify-between gap-3 text-sm">
        {w.notices}
        <Switch checked={state.notices === "on"} onCheckedChange={setNotices} />
      </label>
      {state.notices === "blocked" && <p className="text-xs text-muted-foreground">{w.blocked}</p>}
      {past && <Changes releases={state.history} none={w.none} />}
    </section>
  );
}
