import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Trilha Santa Bronx — Treinamento" },
      { name: "description", content: "Treinamento completo para consultores da Loja Santa Bronx. Aprenda sobre produtos, dores dos clientes, objeções e técnicas de venda." },
      { property: "og:title", content: "Trilha Santa Bronx — Treinamento" },
      { property: "og:description", content: "Treinamento completo para consultores da Loja Santa Bronx. Aprenda sobre produtos, dores dos clientes, objeções e técnicas de venda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Trilha Santa Bronx — Treinamento" },
      { name: "twitter:description", content: "Treinamento completo para consultores da Loja Santa Bronx. Aprenda sobre produtos, dores dos clientes, objeções e técnicas de venda." },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="dark">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    document.body.style.pointerEvents = "";
    document.documentElement.style.pointerEvents = "";

    const backupRaw = localStorage.getItem("impersonation:admin-session");
    if (backupRaw) {
      try {
        const backup = JSON.parse(backupRaw) as {
          storageKey?: string | null;
          storageValue?: string | null;
        };
        if (backup.storageKey && backup.storageValue) {
          localStorage.setItem(backup.storageKey, backup.storageValue);
        }
      } catch {
        // If the old backup is malformed, still clear the stale lock below.
      }
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith("impersonation:")) keysToRemove.push(key);
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    sessionStorage.removeItem("impersonation:admin-session");
    sessionStorage.removeItem("impersonation:target");

    // Defensive: Radix Dialog/Popover às vezes deixa `pointer-events: none`
    // no <body> depois de fechar (especialmente quando abrimos e fechamos
    // vários popovers em sequência no /admin). Isso trava TODOS os cliques
    // da página. Um observer barato desfaz esse estado quando não há mais
    // nenhum overlay/dialog aberto no DOM.
    const unstick = () => {
      const hasOpenOverlay = !!document.querySelector(
        '[data-state="open"][role="dialog"], [data-state="open"][role="alertdialog"], [data-radix-popper-content-wrapper]',
      );
      if (!hasOpenOverlay) {
        if (document.body.style.pointerEvents === "none") {
          document.body.style.pointerEvents = "";
        }
        if (document.body.getAttribute("aria-hidden") === "true") {
          document.body.removeAttribute("aria-hidden");
        }
        const root = document.getElementById("root");
        if (root?.getAttribute("aria-hidden") === "true") {
          root.removeAttribute("aria-hidden");
        }
      }
    };
    const observer = new MutationObserver(unstick);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["style", "aria-hidden"],
      childList: true,
      subtree: true,
    });
    const interval = window.setInterval(unstick, 1500);
    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, []);


  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
