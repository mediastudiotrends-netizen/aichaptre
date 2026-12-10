import { supabase } from "@/integrations/supabase/client";

const REWARDS_EVENT = "aic:rewards-changed";

// Any screen can listen so a new award shows up instantly everywhere.
export function notifyRewardsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(REWARDS_EVENT));
}

export function subscribeRewards(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(REWARDS_EVENT, handler);
  window.addEventListener("focus", handler);
  return () => {
    window.removeEventListener(REWARDS_EVENT, handler);
    window.removeEventListener("focus", handler);
  };
}

// Real reward engine: every award goes through here so points always persist.
export async function getRewards() {
  const { data } = await supabase.from("rewards").select("points,bonus_minutes").maybeSingle();
  return { points: data?.points ?? 0, bonusMinutes: data?.bonus_minutes ?? 0 };
}

export async function addPoints(amount: number): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  const { points } = await getRewards();
  const next = Math.max(0, points + amount);
  const { error } = await supabase
    .from("rewards")
    .upsert({ user_id: user.id, points: next }, { onConflict: "user_id" });
  if (error) return points;
  notifyRewardsChanged();
  return next;
}

export async function addBonusMinutes(minutes: number): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  const { bonusMinutes } = await getRewards();
  const next = bonusMinutes + minutes;
  const { error } = await supabase
    .from("rewards")
    .upsert({ user_id: user.id, bonus_minutes: next }, { onConflict: "user_id" });
  if (error) return bonusMinutes;
  notifyRewardsChanged();
  return next;
}

export async function spendPoints(cost: number): Promise<boolean> {
  const { points } = await getRewards();
  if (points < cost) return false;
  await addPoints(-cost);
  notifyRewardsChanged();
  return true;
}
