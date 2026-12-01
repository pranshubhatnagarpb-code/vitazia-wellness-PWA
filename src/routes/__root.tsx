import type { ReactNode } from "react";
import { Outlet, Link, createRootRoute } from "@tanstack/react-router";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { InstallPrompt } from "@/components/install-prompt";
import "../styles.css";

function GateScreen({ title, description }: { title: string; description: string }) {
  const { signOut } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <div className="max-w-sm text-center">
        <h1 className="font-display text-xl font-bold text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        <button
          onClick={() => signOut()}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 active:scale-95"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function AccessGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, clientProfile, accessDisabled } = useAuth();

  if (accessDisabled) {
    return (
      <GateScreen
        title="Service period has ended"
        description="Your access to the client portal has been paused. Please contact the clinic to renew your service."
      />
    );
  }

  // Signed in with a real Supabase session, but no clients row links to it
  // (e.g. the portal link was removed, or something went wrong when the
  // team set up access). Without this, pages that wait on clientProfile
  // would spin forever instead of telling the person what's wrong.
  if (!isLoading && isAuthenticated && !clientProfile) {
    return (
      <GateScreen
        title="Account not linked"
        description="We couldn't find a client profile linked to your account. Please contact your nutritionist so they can reconnect it."
      />
    );
  }

  return <>{children}</>;
}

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

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Vitazia Wellness — Client Portal" },
      { name: "description", content: "Your personal nutrition journey" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootComponent() {
  return (
    <AuthProvider>
      <AccessGate>
        <Outlet />
      </AccessGate>
      <InstallPrompt />
    </AuthProvider>
  );
}