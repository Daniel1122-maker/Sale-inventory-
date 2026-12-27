import { supabase } from "./supabase";

export const money = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(value ?? 0));

export const dateTime = (value?: string | null) =>
  value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.rpc(name as any, args as any);
  if (error) throw error;
  return data as T;
}

export function messageOf(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object") {
    const value = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const message = typeof value.message === "string" ? value.message : "";
    const details = typeof value.details === "string" ? value.details : "";
    const hint = typeof value.hint === "string" ? value.hint : "";
    const code = typeof value.code === "string" ? value.code : "";
    return [message, details, hint, code ? `(code ${code})` : ""].filter(Boolean).join(" — ") || "Something went wrong. Please try again.";
  }
  return "Something went wrong. Please try again.";
}
