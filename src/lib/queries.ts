import { supabase } from "./supabase";

export const money = (value: number | string | null | undefined) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(value ?? 0));

export const dateTime = (value?: string | null) =>
  value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

export async function rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw error;
  return data as T;
}

export async function rows<T = any>(table: string, query: (builder: any) => any): Promise<T[]> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await query(supabase.from(table));
  if (error) throw error;
  return (data ?? []) as T[];
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
