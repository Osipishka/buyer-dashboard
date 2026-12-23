import { PackageOpen } from "lucide-react";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <section className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-sm sm:p-10">
        <div className="mb-6 grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
          <PackageOpen size={30} aria-hidden />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Кабинет покупателя</h1>
        <p className="mt-3 text-muted-foreground">Прототип в разработке</p>
      </section>
    </main>
  );
}
