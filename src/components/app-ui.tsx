import type { ButtonHTMLAttributes, ReactNode } from "react";

// Gradient is derived from this project's own --primary token (see the
// --hero-* variables in styles.css) rather than introducing a new brand
// colour, so it automatically matches whatever the brand colour is.
export const HERO_GRADIENT = "bg-gradient-to-br from-[var(--hero-from)] via-[var(--hero-via)] to-[var(--hero-to)]";

interface PageHeroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function PageHero({ eyebrow, title, subtitle, icon, children, className = "" }: PageHeroProps) {
  return (
    <div className={`relative overflow-hidden rounded-3xl ${HERO_GRADIENT} p-5 text-white shadow-lg shadow-primary/20 ${className}`}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[var(--hero-glow)]/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">{eyebrow}</p>
            )}
            <h1 className="mt-1 font-display text-2xl font-bold leading-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
          </div>
          {icon && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              {icon}
            </div>
          )}
        </div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}

export function HeroStat({ label, value, hint }: { label: ReactNode; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur-sm">
      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-white/65">{label}</p>
      {/* Wraps (rather than truncating to one line) since values like a
          client's goal are short phrases, not just a number/unit. */}
      <p className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-snug text-white">{value}</p>
      {hint && <p className="truncate text-[11px] text-white/70">{hint}</p>}
    </div>
  );
}

export function HeroProgressBar({ percent }: { percent: number }) {
  const width = Math.max(3, Math.min(100, Number.isFinite(percent) ? percent : 3));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[var(--hero-glow)] to-white transition-all"
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function HeroButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: { children: ReactNode; variant?: "primary" | "ghost"; className?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles =
    variant === "primary"
      ? "bg-white text-primary"
      : "bg-white/15 text-white ring-1 ring-white/25";
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-transform active:scale-95 ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const ICON_TINTS = {
  primary: "bg-primary/10 text-primary",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  sky: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
} as const;

export type IconTint = keyof typeof ICON_TINTS;

interface SectionCardProps {
  icon?: ReactNode;
  iconTint?: IconTint;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function SectionCard({
  icon,
  iconTint = "primary",
  title,
  subtitle,
  action,
  children,
  className = "",
  bodyClassName = "",
}: SectionCardProps) {
  return (
    <div className={`rounded-3xl border bg-card p-5 shadow-sm ${className}`}>
      <div className="mb-3 flex items-center gap-3">
        {icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TINTS[iconTint]}`}>
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-sm font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children && <div className={bodyClassName}>{children}</div>}
    </div>
  );
}

export function MicroLabel({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{children}</p>;
}
