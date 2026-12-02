import { cache } from "react";
import { createServerClient } from "@/lib/supabase/server";
import type { Store } from "@/lib/finance/types";

export type Category = { id: string; scope: "business" | "personal"; kind: "income" | "expense"; name: string };

// cache: одна загрузка на запрос, даже если страница просит несколько раз
export const getStores = cache(async (): Promise<Store[]> => {
  const sb = await createServerClient();
  const load = () => sb.from("stores").select("id,name,sort_order").order("sort_order");
  let { data, error } = await load();
  if (error) throw error;
  if (!data?.length) {
    // Первый вход мог пройти до настройки базы — создаём магазины и категории сейчас.
    const seeded = await sb.rpc("seed_defaults");
    if (seeded.error) throw seeded.error;
    ({ data, error } = await load());
    if (error) throw error;
  }
  return (data ?? []).map((s) => ({ id: s.id, name: s.name, sortOrder: s.sort_order }));
});

export async function getCategories(scope?: Category["scope"]): Promise<Category[]> {
  const sb = await createServerClient();
  let q = sb.from("categories").select("id,scope,kind,name").order("name");
  if (scope) q = q.eq("scope", scope);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Category[];
}

export type FixedCostRow = { id: string; store_id: string | null; category_id: string; name: string; amount: number };

/** Постоянные расходы. Если таблицы ещё нет (SQL не запущен) — пустой список, сайт не падает. */
export const getFixedCosts = cache(async (): Promise<FixedCostRow[]> => {
  const sb = await createServerClient();
  const { data, error } = await sb.from("fixed_costs").select("id,store_id,category_id,name,amount").order("created_at");
  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") return [];
    throw error;
  }
  return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
});

export const getTaxRate = cache(async (): Promise<number> => {
  const sb = await createServerClient();
  const { data, error } = await sb.from("settings").select("tax_rate").maybeSingle();
  if (error) throw error;
  return data ? Number(data.tax_rate) : 0.02;
});
