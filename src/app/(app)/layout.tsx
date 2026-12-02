import { Nav } from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <Nav />
      <main className="md:pl-56 pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8">
        <div className="mx-auto max-w-3xl px-4 py-5 md:py-8">{children}</div>
      </main>
    </div>
  );
}
