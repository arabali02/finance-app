// Показывается сразу после нажатия, пока сервер готовит страницу.
export default function Loading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Загрузка">
      <div className="h-8 w-40 rounded-lg bg-surface-2" />
      <div className="card space-y-3">
        <div className="h-4 w-24 rounded bg-surface-2" />
        <div className="h-10 w-48 rounded bg-surface-2" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-16 rounded-xl bg-surface-2" />
          <div className="h-16 rounded-xl bg-surface-2" />
        </div>
      </div>
      <div className="card h-40" />
    </div>
  );
}
