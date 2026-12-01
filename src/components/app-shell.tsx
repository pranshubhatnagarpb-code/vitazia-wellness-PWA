import { Link, useLocation } from "@tanstack/react-router";
import { LayoutDashboard, Utensils, TrendingUp, FlaskConical, User, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const navItems = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/diet-plan", label: "Diet", icon: Utensils },
  { to: "/progress", label: "Progress", icon: TrendingUp },
  { to: "/blood-reports", label: "Reports", icon: FlaskConical },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function BottomNav() {
  const location = useLocation();
  return (
    <nav className="safe-area-bottom fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-card/90 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.15)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-2">
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-1 px-3 py-1 transition-colors active:scale-95"
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-primary/10" : ""
                }`}
              >
                <Icon
                  className={active ? "h-5 w-5 text-primary" : "h-5 w-5 text-muted-foreground"}
                  strokeWidth={active ? 2.25 : 1.75}
                />
              </span>
              <span
                className={`text-[11px] transition-colors ${
                  active ? "font-semibold text-primary" : "font-medium text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AppHeader({ title }: { title: string }) {
  const { signOut } = useAuth();

  return (
    <header className="safe-area-top sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <h1 className="font-display text-lg font-bold text-foreground">{title}</h1>
        <button
          onClick={signOut}
          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
          aria-label="Sign out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

export function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppHeader title={title} />
      <main className="mx-auto max-w-lg px-4 py-5 pb-24">{children}</main>
      <BottomNav />
    </div>
  );
}
