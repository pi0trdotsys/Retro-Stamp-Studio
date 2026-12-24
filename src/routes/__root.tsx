import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { useEffect, useRef, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { chosenLanguage, requestLanguage, translate, type TextKey } from "../lib/i18n";
import { RequestLanguage, getChoice, getLanguage, useLanguage } from "../lib/language";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "../components/ui/sonner";

function NotFoundComponent() {
  const { tr } = useLanguage();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{tr("notFound")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{tr("notFoundDetails")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tr("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const { tr } = useLanguage();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{tr("loadFailed")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{tr("loadFailedDetails")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tr("tryAgain")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {tr("goHome")}
          </a>
        </div>
      </div>
    </div>
  );
}

const getPageLanguage = createIsomorphicFn()
  .server(() => ({
    language: requestLanguage(getRequest()),
    choice: chosenLanguage(getRequest().headers.get("cookie")),
  }))
  .client(() => ({ language: getLanguage(), choice: getChoice() }));

const title = (key: TextKey) => translate(getPageLanguage().language, key);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: title("siteTitle") },
      {
        name: "description",
        content: title("siteDescription"),
      },
      { name: "author", content: "LUMA" },
      { property: "og:title", content: title("siteTitle") },
      {
        property: "og:description",
        content: title("siteDescription"),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <RequestLanguage.Provider value={getPageLanguage()}>
      <Page>{children}</Page>
    </RequestLanguage.Provider>
  );
}

function Page({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  return (
    <html lang={language}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { language, tr } = useLanguage();
  const router = useRouter();
  const shown = useRef(language);

  // The page title and description come from the route, so after a change they are read again.
  useEffect(() => {
    if (shown.current === language) return;
    shown.current = language;
    void router.invalidate();
  }, [language, router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster position="bottom-center" richColors containerAriaLabel={tr("messages")} />
    </QueryClientProvider>
  );
}
