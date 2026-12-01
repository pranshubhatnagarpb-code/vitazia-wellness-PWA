// Friendlier client-facing copy for the raw goal value staff pick in the
// PMS client form (a fixed set of snake_case options — see `goals` in
// Vitazia PMS/src/components/clients/ClientFormDialog.tsx). Phrased as a
// short, personal sentence rather than echoing the admin form's label
// verbatim (e.g. "weight_loss" / "Weight Loss" -> "Lose weight").
const GOAL_LABELS: Record<string, string> = {
  weight_loss: "Lose weight",
  weight_gain: "Gain weight",
  maintain: "Maintain weight",
  muscle_building: "Build muscle",
  disease_management: "Manage condition",
};

export function formatGoal(goal: string | null | undefined): string {
  if (!goal) return "Not set yet";
  if (GOAL_LABELS[goal]) return GOAL_LABELS[goal];
  // Fallback for any value outside the known set, so a future PMS option
  // still reads as plain text instead of a raw snake_case string.
  const spaced = goal.replace(/_/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
