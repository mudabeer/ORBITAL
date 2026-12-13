export function ViewportHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-4 px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:pt-5">
      <div className="flex min-w-0 items-baseline gap-2.5 sm:gap-3">
        <h1 className="text-xs font-semibold tracking-[0.26em] text-slate-100/95 sm:text-sm sm:tracking-[0.28em]">
          ORBITAL
        </h1>
        <span className="hidden truncate text-xs tracking-wider text-slate-400/80 md:inline">
          Explore Earth. Track Beyond.
        </span>
      </div>

      <div className="shrink-0 text-[10px] font-medium tracking-widest text-slate-500 uppercase sm:text-[11px]">
        <span className="sm:hidden">Touch to orbit · Pinch to zoom</span>
        <span className="hidden sm:inline">Drag to orbit · Scroll to zoom</span>
      </div>
    </header>
  )
}
