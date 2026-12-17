export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white text-zinc-950 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-24">
        <p className="text-sm font-medium tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
          LLM cost optimizer
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          TokenCompass
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          TokenCompass will help engineering teams understand what their LLM
          workloads cost and where savings may be available.
        </p>
        <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
          This is the initial application scaffold. Workload entry and cost
          reporting are under construction.
        </p>
      </main>
    </div>
  );
}
