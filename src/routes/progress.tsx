import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type { BcaMeasurement, ClientMeasurement, ProgressEntry } from "@/lib/types";
import { PageShell } from "@/components/app-shell";
import { EmptyState, LoadingSpinner } from "@/components/ui-cards";
import { PageHero, HeroStat, HeroButton, SectionCard, MicroLabel } from "@/components/app-ui";
import { TrendAreaChart } from "@/components/trend-chart";
import { TrendingUp, Scale, Activity, Ruler, Percent, Plus, HeartPulse, ChevronDown } from "lucide-react";
import { MeasurementForm } from "@/components/measurement-form";
import { HealthCheckinForm } from "@/components/health-checkin-form";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";

export const Route = createFileRoute("/progress")({
  component: ProgressPage,
});

type MetricKey =
  | "weight"
  | "bmi"
  | "body_fat_percentage"
  | "waist"
  | "hip"
  | "chest"
  | "thigh"
  | "arm"
  | "neck";

const METRIC_LABEL: Record<MetricKey, string> = {
  weight: "Weight",
  bmi: "BMI",
  body_fat_percentage: "Body Fat",
  waist: "Waist",
  hip: "Hip",
  chest: "Chest",
  thigh: "Thigh",
  arm: "Arm",
  neck: "Neck",
};

const METRIC_UNIT: Record<MetricKey, string> = {
  weight: "kg",
  bmi: "",
  body_fat_percentage: "%",
  waist: "cm",
  hip: "cm",
  chest: "cm",
  thigh: "cm",
  arm: "cm",
  neck: "cm",
};

// BCA (Body Composition Analysis) — staff-entered machine readings, separate
// from the tape-measurement metrics above. Same 8-parameter set shown in the
// PMS's own BCA tables/entry form.
type BcaKey =
  | "weight"
  | "resting_metabolism"
  | "bmi"
  | "body_fat_percent"
  | "body_fat_kg"
  | "subcutaneous_fat_percent"
  | "subcutaneous_fat_kg"
  | "muscle_mass";

const BCA_METRICS: BcaKey[] = [
  "weight",
  "resting_metabolism",
  "bmi",
  "body_fat_percent",
  "body_fat_kg",
  "subcutaneous_fat_percent",
  "subcutaneous_fat_kg",
  "muscle_mass",
];

const BCA_LABEL: Record<BcaKey, string> = {
  weight: "Weight",
  resting_metabolism: "BMR",
  bmi: "BMI",
  body_fat_percent: "Body Fat %",
  body_fat_kg: "Body Fat (kg)",
  subcutaneous_fat_percent: "Subcutaneous Fat %",
  subcutaneous_fat_kg: "Subcutaneous Fat (kg)",
  muscle_mass: "Muscle Mass",
};

const BCA_UNIT: Record<BcaKey, string> = {
  weight: "kg",
  resting_metabolism: "",
  bmi: "",
  body_fat_percent: "%",
  body_fat_kg: "kg",
  subcutaneous_fat_percent: "%",
  subcutaneous_fat_kg: "kg",
  muscle_mass: "",
};

const SUMMARY_METRICS: MetricKey[] = ["weight", "bmi", "waist", "hip", "body_fat_percentage"];
const CHART_METRICS: MetricKey[] = ["weight", "bmi", "waist"];

// Lower is better for these metrics
const LOWER_IS_BETTER: MetricKey[] = [
  "weight", "bmi", "body_fat_percentage", "waist", "hip", "chest", "thigh", "arm", "neck",
];

interface MetricTrend {
  key: MetricKey;
  first: number;
  latest: number;
  change: number;
  pct: number;
  positive: boolean; // true = improvement
}

function buildTrends(measurements: ClientMeasurement[]): MetricTrend[] {
  if (measurements.length < 2) return [];
  const first = measurements[0];
  const last = measurements[measurements.length - 1];
  const trends: MetricTrend[] = [];
  for (const key of HISTORY_METRICS) {
    const f = first[key];
    const l = last[key];
    if (typeof f !== "number" || typeof l !== "number") continue;
    const change = l - f;
    const pct = f !== 0 ? (change / f) * 100 : 0;
    const positive = LOWER_IS_BETTER.includes(key) ? change < 0 : change > 0;
    trends.push({ key, first: f, latest: l, change, pct, positive });
  }
  return trends;
}

function OverallAnalysisCard({ measurements }: { measurements: ClientMeasurement[] }) {
  const trends = buildTrends(measurements);

  if (trends.length === 0) {
    return (
      <SectionCard icon={<TrendingUp className="h-4.5 w-4.5" />} title="Overall Analysis">
        <p className="text-xs text-muted-foreground">
          Log at least 2 measurements to see your trend analysis.
        </p>
      </SectionCard>
    );
  }

  const improved = trends.filter((t) => t.positive);
  const worsened = trends.filter((t) => !t.positive && Math.abs(t.change) > 0.01);

  const spanDays = Math.round(
    (new Date(measurements[measurements.length - 1].measurement_date).getTime() -
      new Date(measurements[0].measurement_date).getTime()) /
      (1000 * 60 * 60 * 24)
  );

  let headline = "";
  if (improved.length > worsened.length) {
    headline = "Overall progress is looking positive!";
  } else if (worsened.length > improved.length) {
    headline = "Some metrics need attention — keep going!";
  } else {
    headline = "Mixed progress — consistency is key.";
  }

  // Bar chart data: % change, positive = improvement (flipped sign for "lower is better" metrics)
  const chartData = trends.map((t) => ({
    name: METRIC_LABEL[t.key],
    pct: parseFloat((t.positive ? Math.abs(t.pct) : -Math.abs(t.pct)).toFixed(1)),
    positive: t.positive,
  }));

  return (
    <SectionCard
      icon={<TrendingUp className="h-4.5 w-4.5" />}
      title="Overall Analysis"
      subtitle={spanDays > 0 ? `Over ${spanDays} day${spanDays !== 1 ? "s" : ""}` : undefined}
    >
      <p className="mb-3 text-xs text-muted-foreground">{headline}</p>

      <ResponsiveContainer width="100%" height={Math.max(120, chartData.length * 32)}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 24, left: 4, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <ReferenceLine x={0} stroke="var(--border)" />
          <Tooltip
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "0.75rem",
              fontSize: 12,
            }}
            formatter={(v) => [`${Number(v) > 0 ? "+" : ""}${v}%`, "Change"]}
          />
          <Bar dataKey="pct" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.positive ? "var(--color-success)" : "var(--color-destructive)"}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-success" />
          {improved.length} improving
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-destructive" />
          {worsened.length} to work on
        </span>
      </div>
    </SectionCard>
  );
}
const HISTORY_METRICS: MetricKey[] = [
  "weight",
  "bmi",
  "body_fat_percentage",
  "waist",
  "hip",
  "chest",
  "thigh",
  "arm",
  "neck",
];

function MetricIcon({ k }: { k: MetricKey }): ReactNode {
  if (k === "weight") return <Scale className="h-4 w-4" />;
  if (k === "bmi") return <Activity className="h-4 w-4" />;
  if (k === "body_fat_percentage") return <Percent className="h-4 w-4" />;
  return <Ruler className="h-4 w-4" />;
}

function ProgressPage() {
  const { clientProfile, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [measurements, setMeasurements] = useState<ClientMeasurement[]>([]);
  const [bcaMeasurements, setBcaMeasurements] = useState<BcaMeasurement[]>([]);
  const [progressEntries, setProgressEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showCheckinForm, setShowCheckinForm] = useState(false);
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate({ to: "/login" });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const loadMeasurements = useCallback(async () => {
    if (!clientProfile) return;
    const [measRes, bcaRes, entriesRes] = await Promise.all([
      supabase
        .from("client_measurements")
        .select("*")
        .eq("client_id", clientProfile.id)
        .order("measurement_date", { ascending: true }),
      supabase
        .from("body_measurements" as any)
        .select("*")
        .eq("client_id", clientProfile.id)
        .order("measurement_date", { ascending: true }),
      supabase
        .from("client_progress_entries")
        .select("*")
        .eq("client_id", clientProfile.id)
        .order("entry_date", { ascending: false }),
    ]);
    setMeasurements((measRes.data ?? []) as ClientMeasurement[]);
    setBcaMeasurements((bcaRes.data ?? []) as unknown as BcaMeasurement[]);
    setProgressEntries((entriesRes.data ?? []) as ProgressEntry[]);
    setLoading(false);
  }, [clientProfile]);

  useEffect(() => {
    if (!clientProfile) return;
    loadMeasurements();
  }, [clientProfile, loadMeasurements]);

  if (authLoading || !isAuthenticated) return <LoadingSpinner />;

  // latest measurement (last in asc order)
  const latest = measurements.length > 0 ? measurements[measurements.length - 1] : null;
  const previous = measurements.length > 1 ? measurements[measurements.length - 2] : null;
  const weightChange = latest?.weight != null && previous?.weight != null ? latest.weight - previous.weight : null;

  // which metrics actually have any data?
  const hasData = (k: MetricKey) =>
    measurements.some((m) => m[k] !== null && m[k] !== undefined);

  const summaryAvailable = SUMMARY_METRICS.filter(hasData);
  const chartsAvailable = CHART_METRICS.filter(hasData);

  // Latest BCA reading (last in asc order) — entered by staff via the PMS,
  // read-only here.
  const latestBca = bcaMeasurements.length > 0 ? bcaMeasurements[bcaMeasurements.length - 1] : null;
  const previousBca = bcaMeasurements.length > 1 ? bcaMeasurements[bcaMeasurements.length - 2] : null;
  const bcaAvailable = latestBca
    ? BCA_METRICS.filter((k) => latestBca[k] !== null && latestBca[k] !== undefined)
    : [];

  // Hero Weight/Change/BMI: a client who's only ever been measured via the
  // PMS's BCA machine (never filled the "Add measurement" form themselves)
  // has data in bcaMeasurements but nothing in measurements — previously the
  // hero only ever read from the latter, so it silently showed "—" even
  // though real data existed. Pick whichever source's latest entry is more
  // recent, and compute the change from that same source's own previous
  // entry so the two numbers stay consistent with each other.
  const latestDate = latest ? new Date(latest.measurement_date).getTime() : -Infinity;
  const latestBcaDate = latestBca ? new Date(latestBca.measurement_date).getTime() : -Infinity;
  const useBcaForHero = latestBcaDate > latestDate;
  const heroWeight = useBcaForHero ? latestBca?.weight ?? null : latest?.weight ?? null;
  const heroBmi = useBcaForHero ? latestBca?.bmi ?? null : latest?.bmi ?? null;
  const heroWeightChange = useBcaForHero
    ? (latestBca?.weight != null && previousBca?.weight != null ? latestBca.weight - previousBca.weight : null)
    : weightChange;

  return (
    <PageShell title="My Progress">
      <div className="space-y-5">
        <PageHero eyebrow="Progress" title="Your health journey" subtitle="Track measurements and check-ins over time">
          <div className="grid grid-cols-3 gap-2">
            <HeroStat label="Weight" value={heroWeight != null ? `${heroWeight} kg` : "—"} />
            <HeroStat
              label="Change"
              value={heroWeightChange != null ? `${heroWeightChange > 0 ? "+" : ""}${heroWeightChange.toFixed(1)} kg` : "—"}
            />
            <HeroStat label="BMI" value={heroBmi ?? "—"} />
          </div>
          <div className="mt-3 flex gap-2">
            {clientProfile && (
              <HeroButton onClick={() => setShowCheckinForm(true)}>
                <HeartPulse className="h-3.5 w-3.5" /> Log check-in
              </HeroButton>
            )}
            {clientProfile && (
              <HeroButton variant="ghost" onClick={() => setShowForm(true)}>
                <Plus className="h-3.5 w-3.5" /> Add measurement
              </HeroButton>
            )}
          </div>
        </PageHero>

        {/* Health Check-in section */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-semibold text-foreground">Health Check-ins</h3>
              <p className="text-xs text-muted-foreground">Log how you're feeling periodically</p>
            </div>
          </div>

          {progressEntries.length === 0 ? (
            <div className="rounded-3xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
              No check-ins yet — tap "Log check-in" above to record your first one.
            </div>
          ) : (
            <div className="space-y-2">
              {progressEntries.map((entry) => {
                const isOpen = expandedEntry === entry.id;
                const ratings = [
                  ["Sleep", entry.sleep_quality_rating], ["Digestion", entry.digestion_rating],
                  ["Energy", entry.energy_rating], ["Skin", entry.skin_rating],
                  ["Hair", entry.hair_rating],
                ].filter(([, v]) => v != null) as [string, number][];
                return (
                  <div key={entry.id} className="rounded-3xl border bg-card">
                    <button
                      onClick={() => setExpandedEntry(isOpen ? null : entry.id)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm font-semibold text-foreground">
                          {new Date(entry.entry_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        {entry.weight_kg && <span className="text-xs text-muted-foreground">{entry.weight_kg} kg</span>}
                        {ratings.slice(0, 3).map(([label, val]) => (
                          <span key={label} className="text-xs text-muted-foreground">{label} {val}/5</span>
                        ))}
                      </div>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="border-t px-4 pb-4 pt-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {entry.weight_kg != null && <div><span className="text-muted-foreground">Weight </span><span className="font-medium">{entry.weight_kg} kg</span></div>}
                          {entry.sleep_hours != null && <div><span className="text-muted-foreground">Sleep </span><span className="font-medium">{entry.sleep_hours} hrs</span></div>}
                          {entry.water_intake && <div><span className="text-muted-foreground">Water </span><span className="font-medium">{entry.water_intake}</span></div>}
                          {entry.activity_level && <div><span className="text-muted-foreground">Activity </span><span className="font-medium capitalize">{entry.activity_level.replace("_", " ")}</span></div>}
                          {entry.screen_time_hrs != null && <div><span className="text-muted-foreground">Screen </span><span className="font-medium">{entry.screen_time_hrs} hrs</span></div>}
                          {entry.stress_rating != null && <div><span className="text-muted-foreground">Stress </span><span className="font-medium">{entry.stress_rating}/5</span></div>}
                        </div>
                        {ratings.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 border-t pt-2 text-xs">
                            {([
                              ["Sleep quality", entry.sleep_quality_rating], ["Digestion", entry.digestion_rating],
                              ["Energy", entry.energy_rating], ["Fatigue", entry.fatigue_rating],
                              ["Skin", entry.skin_rating], ["Hair", entry.hair_rating],
                              ["Acidity", entry.acidity_rating], ["Bloating", entry.bloating_rating],
                            ] as [string, number | null][]).filter(([, v]) => v != null).map(([label, val]) => (
                              <div key={label}><span className="text-muted-foreground">{label} </span><span className="font-medium">{val}/5</span></div>
                            ))}
                          </div>
                        )}
                        {entry.blood_parameters?.length ? (
                          <p className="border-t pt-2 text-xs text-muted-foreground">Blood markers: {entry.blood_parameters.join(", ")}</p>
                        ) : null}
                        {entry.notes && <p className="border-t pt-2 text-xs text-muted-foreground">{entry.notes}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : measurements.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-10 w-10" />}
            title="No measurements yet"
            description='Tap "Add measurement" above to log your first one, or wait for your nutritionist to record one.'
          />
        ) : (
          <div className="space-y-5">
            {/* Latest summary */}
            {latest && summaryAvailable.length > 0 && (
              <div>
                <div className="mb-2 flex items-baseline justify-between">
                  <h3 className="font-display text-sm font-semibold text-foreground">
                    Latest Summary
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {new Date(latest.measurement_date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {summaryAvailable.map((k) => {
                    const val = latest[k];
                    const prev = previous?.[k];
                    const delta =
                      typeof val === "number" && typeof prev === "number" ? val - prev : null;
                    const improves = delta !== null
                      ? (LOWER_IS_BETTER.includes(k) ? delta < 0 : delta > 0)
                      : null;
                    return (
                      <div key={k} className="rounded-2xl border bg-card p-4">
                        <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                          <MetricIcon k={k} />
                          <MicroLabel>{METRIC_LABEL[k]}</MicroLabel>
                        </div>
                        <p className="font-display text-2xl font-bold text-foreground">
                          {val ?? "—"}
                          {val !== null && METRIC_UNIT[k] && (
                            <span className="ml-1 text-sm font-medium text-muted-foreground">
                              {METRIC_UNIT[k]}
                            </span>
                          )}
                        </p>
                        {delta !== null && (
                          <span
                            className={`mt-1.5 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              improves
                                ? "bg-success/10 text-success"
                                : delta === 0
                                  ? "bg-muted text-muted-foreground"
                                  : "bg-destructive/10 text-destructive"
                            }`}
                          >
                            {delta > 0 ? "+" : ""}
                            {delta.toFixed(1)} {METRIC_UNIT[k]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Trends */}
            <div className="space-y-4">
              <h3 className="font-display text-sm font-semibold text-foreground">Trends</h3>
              <OverallAnalysisCard measurements={measurements} />
              {chartsAvailable.map((k) => {
                const data = measurements
                  .filter((m) => m[k] !== null && m[k] !== undefined)
                  .map((m) => ({
                    date: new Date(m.measurement_date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    }),
                    value: m[k],
                  }));
                if (data.length === 0) return null;
                return (
                  <SectionCard
                    key={k}
                    icon={<MetricIcon k={k} />}
                    title={`${METRIC_LABEL[k]}${METRIC_UNIT[k] ? ` (${METRIC_UNIT[k]})` : ""}`}
                  >
                    <TrendAreaChart data={data} gradientId={`progress-${k}`} />
                  </SectionCard>
                );
              })}
            </div>

            {/* History */}
            <div>
              <h3 className="mb-3 font-display text-sm font-semibold text-foreground">
                Measurement History
              </h3>
              <div className="space-y-2">
                {[...measurements].reverse().map((m) => {
                  const visibleMetrics = HISTORY_METRICS.filter(
                    (k) => m[k] !== null && m[k] !== undefined
                  );
                  const note = m.measurement_notes ?? m.notes ?? null;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border bg-card p-4"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-semibold text-foreground">
                          {new Date(m.measurement_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      {visibleMetrics.length > 0 && (
                        <div className="grid grid-cols-3 gap-x-3 gap-y-2">
                          {visibleMetrics.map((k) => (
                            <div key={k}>
                              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                {METRIC_LABEL[k]}
                              </p>
                              <p className="text-sm font-semibold text-foreground">
                                {m[k]}
                                {METRIC_UNIT[k] && (
                                  <span className="ml-0.5 text-xs font-normal text-muted-foreground">
                                    {METRIC_UNIT[k]}
                                  </span>
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      {note && (
                        <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">
                          {note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* BCA (Body Composition Analysis) — staff-entered machine readings */}
        {latestBca && bcaAvailable.length > 0 && (
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="font-display text-sm font-semibold text-foreground">
                Body Composition Analysis (BCA)
              </h3>
              <span className="text-xs text-muted-foreground">
                {new Date(latestBca.measurement_date).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {bcaAvailable.map((k) => {
                const val = latestBca[k];
                return (
                  <div key={k} className="rounded-2xl border bg-card p-4">
                    <div className="mb-2 flex items-center gap-2 text-muted-foreground">
                      <Activity className="h-4 w-4" />
                      <MicroLabel>{BCA_LABEL[k]}</MicroLabel>
                    </div>
                    <p className="font-display text-2xl font-bold text-foreground">
                      {val ?? "—"}
                      {val !== null && BCA_UNIT[k] && (
                        <span className="ml-1 text-sm font-medium text-muted-foreground">
                          {BCA_UNIT[k]}
                        </span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>

            {bcaMeasurements.length > 1 && (
              <div className="mt-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  BCA History
                </h4>
                <div className="space-y-2">
                  {[...bcaMeasurements].reverse().map((m) => {
                    const visible = BCA_METRICS.filter((k) => m[k] !== null && m[k] !== undefined);
                    if (visible.length === 0) return null;
                    return (
                      <div key={m.id} className="rounded-2xl border bg-card p-4">
                        <p className="mb-2 text-sm font-semibold text-foreground">
                          {new Date(m.measurement_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                        <div className="grid grid-cols-3 gap-x-3 gap-y-2">
                          {visible.map((k) => (
                            <div key={k}>
                              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                {BCA_LABEL[k]}
                              </p>
                              <p className="text-sm font-semibold text-foreground">
                                {m[k]}
                                {BCA_UNIT[k] && (
                                  <span className="ml-0.5 text-xs font-normal text-muted-foreground">
                                    {BCA_UNIT[k]}
                                  </span>
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showCheckinForm && clientProfile && (
        <HealthCheckinForm
          clientProfile={clientProfile}
          onClose={() => setShowCheckinForm(false)}
          onSaved={() => {
            setShowCheckinForm(false);
            setLoading(true);
            loadMeasurements();
          }}
        />
      )}

      {showForm && clientProfile && (
        <MeasurementForm
          clientId={clientProfile.id}
          heightCm={clientProfile.height ?? null}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            setLoading(true);
            loadMeasurements();
          }}
        />
      )}
    </PageShell>
  );
}
