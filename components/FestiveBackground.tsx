"use client";

const GLYPHS = ["🪔", "✦", "✧", "❖", "•"];

const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  glyph: GLYPHS[i % GLYPHS.length],
  left: `${((i * 19 + 7) % 96) + 2}%`,
  fontSize: `${11 + (i % 5) * 3}px`,
  animationDelay: `${-((i * 1.7) % 12).toFixed(1)}s`,
  animationDuration: `${10 + (i % 7) * 1.5}s`,
}));

export function FestiveBackground() {
  return (
    <div
      aria-hidden="true"
      className="print:hidden pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b from-[#fffbeb] via-[#fef3c7] to-[#ffe4e6] dark:from-[#12061f] dark:via-[#1b0a2e] dark:to-[#3a0b2c]"
    >
      <div className="animate-blob absolute -left-20 top-10 h-96 w-96 rounded-full bg-rose-400/25 blur-[110px] dark:bg-[#e0307a]/30" />
      <div
        className="animate-blob absolute right-0 top-1/3 h-[28rem] w-[28rem] rounded-full bg-amber-400/25 blur-[120px] dark:bg-[#ff9a1f]/20"
        style={{ animationDelay: "-4s" }}
      />
      <div
        className="animate-blob absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-orange-300/25 blur-[120px] dark:bg-indigo-500/20"
        style={{ animationDelay: "-8s" }}
      />
      <div className="absolute inset-0">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="animate-rise absolute select-none text-amber-600/35 dark:text-[#ffd166]/40"
            style={{
              left: p.left,
              fontSize: p.fontSize,
              animationDelay: p.animationDelay,
              animationDuration: p.animationDuration,
            }}
          >
            {p.glyph}
          </span>
        ))}
      </div>
    </div>
  );
}
