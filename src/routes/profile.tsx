import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { PageShell } from "@/components/app-shell";
import { LoadingSpinner } from "@/components/ui-cards";
import { PageHero, HeroStat, SectionCard } from "@/components/app-ui";
import { Mail, Phone, MapPin, Heart, Ruler, Scale, Target, Calendar, Smartphone } from "lucide-react";
import { formatGoal } from "@/lib/format";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

function ProfileField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number | null | undefined;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">{String(value)}</p>
      </div>
    </div>
  );
}

function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") .concat(parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "").toUpperCase();
}

function ProfilePage() {
  const { clientProfile, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate({ to: "/login" });
    }
  }, [authLoading, isAuthenticated, navigate]);

  if (authLoading || !isAuthenticated) return <LoadingSpinner />;

  const p = clientProfile;

  const age = p?.date_of_birth
    ? Math.floor(
        (Date.now() - new Date(p.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
      )
    : null;

  return (
    <PageShell title="My Profile">
      <div className="space-y-5">
        <PageHero
          eyebrow="Profile"
          title={p?.name ?? "Client"}
          subtitle={p?.email ?? undefined}
          icon={
            <span className="font-display text-base font-bold">{initials(p?.name)}</span>
          }
        >
          <div className="grid grid-cols-3 gap-2">
            <HeroStat label="Height" value={p?.height ? `${p.height} cm` : "—"} />
            <HeroStat label="Weight" value={p?.weight ? `${p.weight} kg` : "—"} />
            <HeroStat label="Age" value={age ? `${age} yrs` : "—"} />
          </div>
        </PageHero>

        <SectionCard icon={<Mail className="h-4.5 w-4.5" />} title="Personal Details" bodyClassName="divide-y divide-border -mt-1">
          <ProfileField icon={<Mail className="h-4 w-4" />} label="Email" value={p?.email} />
          <ProfileField icon={<Phone className="h-4 w-4" />} label="Phone" value={p?.phone} />
          <ProfileField
            icon={<Calendar className="h-4 w-4" />}
            label="Date of Birth"
            value={
              p?.date_of_birth
                ? `${new Date(p.date_of_birth).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}${age ? ` (${age} yrs)` : ""}`
                : null
            }
          />
          <ProfileField icon={<Mail className="h-4 w-4" />} label="Gender" value={p?.gender} />
          <ProfileField icon={<MapPin className="h-4 w-4" />} label="Address" value={p?.address} />
        </SectionCard>

        <SectionCard icon={<Heart className="h-4.5 w-4.5" />} iconTint="rose" title="Health Summary" bodyClassName="divide-y divide-border -mt-1">
          <ProfileField
            icon={<Ruler className="h-4 w-4" />}
            label="Height"
            value={p?.height ? `${p.height} cm` : null}
          />
          <ProfileField
            icon={<Scale className="h-4 w-4" />}
            label="Weight"
            value={p?.weight ? `${p.weight} kg` : null}
          />
          <ProfileField icon={<Target className="h-4 w-4" />} label="Goal" value={p?.goal ? formatGoal(p.goal) : null} />
          <ProfileField
            icon={<Heart className="h-4 w-4" />}
            label="Health Conditions"
            value={p?.health_conditions}
          />
        </SectionCard>

        <SectionCard icon={<Smartphone className="h-4.5 w-4.5" />} iconTint="sky" title="Install the app">
          <p className="text-sm text-muted-foreground">
            Add Vitazia Wellness to your home screen for quick, full-screen access — look for the
            install banner, or use your browser's "Add to Home Screen" option.
          </p>
        </SectionCard>
      </div>
    </PageShell>
  );
}
