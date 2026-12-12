import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Appointment, DietPlan, ClientFeedback, ClientMeasurement } from "@/lib/types";
import { PageShell } from "@/components/app-shell";
import { LoadingSpinner } from "@/components/ui-cards";
import { PageHero, HeroStat, HeroProgressBar, HeroButton, SectionCard } from "@/components/app-ui";
import { Utensils, Calendar, MessageSquare, Sparkles, ChevronRight, ChevronDown, Quote, Target, ClipboardList } from "lucide-react";
import { formatGoal, formatDietPreference } from "@/lib/format";
import { format } from "date-fns";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardPage() {
  const { clientProfile, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState<DietPlan | null>(null);
  const [nextAppointment, setNextAppointment] = useState<Appointment | null>(null);
  const [latestFeedback, setLatestFeedback] = useState<ClientFeedback | null>(null);
  const [latestMeasurement, setLatestMeasurement] = useState<ClientMeasurement | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllNotes, setShowAllNotes] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate({ to: "/login" });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!clientProfile) return;
    const fetchData = async () => {
      const [planRes, apptRes, feedbackRes, measurementRes] = await Promise.all([
        supabase
          .from("diet_plans")
          .select("*")
          .eq("client_id", clientProfile.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("appointments")
          .select("*")
          .eq("client_id", clientProfile.id)
          // Local calendar date, not UTC — toISOString() reads a day behind
          // local time for part of the day in timezones ahead of UTC (e.g.
          // IST), which could hide today's own appointment. Same fix as
          // PMS's useDashboardData.ts.
          .gte("appointment_date", format(new Date(), "yyyy-MM-dd"))
          .order("appointment_date", { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("client_feedback")
          .select("*")
          .eq("client_id", clientProfile.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("client_measurements")
          .select("*")
          .eq("client_id", clientProfile.id)
          .order("measurement_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      setActivePlan(planRes.data);
      setNextAppointment(apptRes.data);
      setLatestFeedback(feedbackRes.data);
      setLatestMeasurement(measurementRes.data as ClientMeasurement | null);
      setLoading(false);
    };
    fetchData();
  }, [clientProfile]);

  if (authLoading || !isAuthenticated) return <LoadingSpinner />;

  const firstName = clientProfile?.name?.split(" ")[0] ?? "there";

  // Derived, presentation-only values from the plan already fetched above —
  // no new data source, just "day X of N" math for the hero progress bar.
  const aiData = (activePlan?.ai_plan_data ?? null) as Record<string, unknown> | null;
  const planStart = activePlan?.start_date ? new Date(activePlan.start_date) : null;
  const planEnd = activePlan?.end_date ? new Date(activePlan.end_date) : null;
  const editableDayCount = aiData?.editableDayCount ? parseInt(String(aiData.editableDayCount), 10) : null;
  const totalDays =
    planStart && planEnd
      ? Math.max(1, Math.round((planEnd.getTime() - planStart.getTime()) / 86400000) + 1)
      : editableDayCount ?? 7;
  const dayIndex = planStart
    ? Math.min(totalDays, Math.max(1, Math.round((Date.now() - planStart.getTime()) / 86400000) + 1))
    : null;
  const importantNotes = Array.isArray(aiData?.importantNotes) ? (aiData!.importantNotes as string[]) : [];
  const visibleNotes = showAllNotes ? importantNotes : importantNotes.slice(0, 4);

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <PageShell title="Dashboard">
      <div className="space-y-5">
        <PageHero
          eyebrow={today}
          title={
            <span className="inline-flex items-center gap-2">
              {greeting()}, {firstName}
              <Sparkles className="h-5 w-5 text-white/80" />
            </span>
          }
          subtitle="Here's your health snapshot"
        >
          {loading ? (
            <div className="flex items-center justify-center py-4">
              <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-white/25 border-t-white" />
            </div>
          ) : activePlan ? (
            <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-semibold">{activePlan.plan_name ?? "Your current plan"}</p>
                {dayIndex && (
                  <span className="shrink-0 text-[11px] font-medium text-white/75">
                    Day {dayIndex} of {totalDays}
                  </span>
                )}
              </div>
              {dayIndex && (
                <div className="mt-2.5">
                  <HeroProgressBar percent={(dayIndex / totalDays) * 100} />
                </div>
              )}
              <Link
                to="/diet-plan"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:text-white"
              >
                View today's meals <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
              <p className="text-sm text-white/85">No active diet plan yet — your nutritionist will publish one here.</p>
            </div>
          )}

          {/* Program names can run long (e.g. "Disease Management with
              weight management program"), so this gets its own full-width
              line rather than squeezing into a stat tile. */}
          {clientProfile?.goal && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-white/85">
              <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{formatGoal(clientProfile.goal)}</span>
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <HeroStat
              label="Weight"
              value={
                latestMeasurement?.weight
                  ? `${latestMeasurement.weight} kg`
                  : clientProfile?.weight
                    ? `${clientProfile.weight} kg`
                    : "—"
              }
            />
            <HeroStat
              label="Next Visit"
              value={
                nextAppointment
                  ? new Date(nextAppointment.appointment_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                  : "—"
              }
            />
          </div>

          <div className="mt-3 flex gap-2">
            <Link to="/diet-plan">
              <HeroButton>
                <Utensils className="h-3.5 w-3.5" /> View Diet Plan
              </HeroButton>
            </Link>
            <Link to="/progress">
              <HeroButton variant="ghost">Log Progress</HeroButton>
            </Link>
          </div>
        </PageHero>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {clientProfile && (clientProfile.goal || clientProfile.diet_preference || clientProfile.service_start_date) && (
              <SectionCard icon={<ClipboardList className="h-4.5 w-4.5" />} iconTint="primary" title="My Program">
                <div className="grid grid-cols-2 gap-3">
                  {clientProfile.goal && (
                    <div className="col-span-2">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Program</p>
                      <p className="text-sm font-medium text-foreground">{formatGoal(clientProfile.goal)}</p>
                    </div>
                  )}
                  {clientProfile.diet_preference && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Diet Preference</p>
                      <p className="text-sm font-medium text-foreground">{formatDietPreference(clientProfile.diet_preference)}</p>
                    </div>
                  )}
                  {clientProfile.service_start_date && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Start Date</p>
                      <p className="text-sm font-medium text-foreground">
                        {new Date(clientProfile.service_start_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  )}
                  {clientProfile.service_duration_months != null && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Duration</p>
                      <p className="text-sm font-medium text-foreground">
                        {clientProfile.service_duration_months} month{clientProfile.service_duration_months === 1 ? "" : "s"}
                      </p>
                    </div>
                  )}
                  {clientProfile.service_end_date && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Valid Till</p>
                      <p className="text-sm font-medium text-foreground">
                        {new Date(clientProfile.service_end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  )}
                </div>
              </SectionCard>
            )}

            {importantNotes.length > 0 && (
              <SectionCard icon={<Sparkles className="h-4.5 w-4.5" />} iconTint="amber" title="Important Notes">
                <ul className="space-y-2.5">
                  {visibleNotes.map((note, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                        {i + 1}
                      </span>
                      <span className="text-sm text-foreground">{note}</span>
                    </li>
                  ))}
                </ul>
                {importantNotes.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllNotes((s) => !s)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary"
                  >
                    {showAllNotes ? "Show less" : `Show all ${importantNotes.length}`}
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllNotes ? "rotate-180" : ""}`} />
                  </button>
                )}
              </SectionCard>
            )}

            {nextAppointment && (
              <SectionCard icon={<Calendar className="h-4.5 w-4.5" />} iconTint="sky" title="Next Appointment">
                <div className="flex items-center gap-3">
                  <div className="flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl border">
                    <div className="w-full bg-primary py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
                      {new Date(nextAppointment.appointment_date).toLocaleDateString("en-IN", { month: "short" })}
                    </div>
                    <div className="py-1 text-lg font-bold text-foreground">
                      {new Date(nextAppointment.appointment_date).getDate()}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {new Date(nextAppointment.appointment_date).toLocaleDateString("en-IN", { weekday: "long" })}
                    </p>
                    {nextAppointment.appointment_time && (
                      <p className="text-xs text-muted-foreground">{nextAppointment.appointment_time}</p>
                    )}
                  </div>
                </div>
              </SectionCard>
            )}

            {latestFeedback?.feedback_text && (
              <SectionCard icon={<MessageSquare className="h-4.5 w-4.5" />} iconTint="emerald" title="Latest Feedback">
                <div className="relative rounded-2xl bg-muted/40 py-3 pl-4 pr-3">
                  <span className="absolute -left-0.5 top-0 h-full w-1 rounded-full bg-gradient-to-b from-primary to-[var(--hero-glow)]" />
                  <Quote className="absolute right-2 top-2 h-6 w-6 text-foreground/5" />
                  <p className="relative text-sm italic text-foreground">{latestFeedback.feedback_text}</p>
                  <p className="relative mt-2 text-[11px] text-muted-foreground">
                    {new Date(latestFeedback.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </p>
                </div>
              </SectionCard>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
