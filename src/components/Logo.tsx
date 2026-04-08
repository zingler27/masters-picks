export function Logo() {
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-5">
      <div
        className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-[#ffcd00] bg-[#006747] shadow-[0_8px_32px_rgba(0,0,0,0.35)]"
        aria-hidden
      >
        <svg viewBox="0 0 100 100" className="h-16 w-16 text-[#ffcd00]">
          <path
            fill="currentColor"
            d="M50 8 L58 38 L88 38 L64 56 L72 86 L50 68 L28 86 L36 56 L12 38 L42 38 Z"
            opacity="0.95"
          />
          <rect x="46" y="62" width="8" height="28" fill="#f5f0e6" rx="1" />
        </svg>
        <span className="absolute -bottom-1 rounded bg-[#ffcd00] px-2 py-0.5 text-[10px] font-bold tracking-widest text-[#006747]">
          AUGUSTA
        </span>
      </div>
      <div className="text-center sm:text-left">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#ffcd00] text-shadow-sm sm:text-4xl">
          Masters Pick ’em
        </h1>
        <p className="mt-1 text-sm text-[#f5f0e6]/90">
          Nine friends · Three tiers · Four rounds · Low total wins
        </p>
      </div>
    </div>
  );
}
