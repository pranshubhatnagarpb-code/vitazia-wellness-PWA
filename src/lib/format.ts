// The PMS client form's "goal" field now stores the client's enrolled
// program name directly (e.g. "Weight loss program", "Diet plan for
// lactating mother" — see `goals` in
// Vitazia PMS/src/components/clients/ClientFormDialog.tsx), which is
// already client-facing text, so it's shown as-is. This map only exists
// for clients created before that change, whose `goal` may still hold one
// of the old fixed snake_case categories.
const LEGACY_GOAL_LABELS: Record<string, string> = {
  weight_loss: "Lose weight",
  weight_gain: "Gain weight",
  maintain: "Maintain weight",
  muscle_building: "Build muscle",
  disease_management: "Manage condition",
};

export function formatGoal(goal: string | null | undefined): string {
  if (!goal) return "Not set yet";
  if (LEGACY_GOAL_LABELS[goal]) return LEGACY_GOAL_LABELS[goal];
  // Anything else (a program name, or any value with no underscores) is
  // already human-readable — just tidy up stray underscores defensively.
  const spaced = goal.replace(/_/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function formatDietPreference(pref: string | null | undefined): string {
  if (!pref) return "Not set";
  return pref
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("-");
}
