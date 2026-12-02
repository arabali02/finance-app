import { CategoriesForm, TaxForm } from "./SettingsForms";
import { getCategories, getFixedCosts, getStores, getTaxRate } from "@/lib/data/refs";
import { FixedCosts } from "./FixedCosts";
import { signOut } from "@/app/login/actions";

export default async function SettingsPage() {
  const [rate, categories, stores, fixed] = await Promise.all([getTaxRate(), getCategories(), getStores(), getFixedCosts()]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Настройки</h1>
      <FixedCosts costs={fixed} stores={stores} categories={categories} />
      <TaxForm percent={Math.round(rate * 10000) / 100} />
      <CategoriesForm categories={categories} />
      <section className="card space-y-3">
        <div>
          <h2 className="font-semibold">Напоминание в конце смены</h2>
          <p className="text-sm text-muted">Каждый день в 21:10 телефон напомнит загрузить отчёт по продажам из Beksar.</p>
        </div>
        <a href="/reminder.ics" className="btn-ghost block text-center">Добавить в Календарь</a>
      </section>
      <form action={signOut}>
        <button className="btn-ghost w-full text-negative">Выйти</button>
      </form>
    </div>
  );
}
