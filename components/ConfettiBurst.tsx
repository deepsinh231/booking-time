"use client";

const CONFETTI_COLORS = [
  "#ffd166",
  "#ff9a1f",
  "#e0307a",
  "#ffffff",
  "#34d399",
];

const PARTICLES = Array.from({ length: 48 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 23) % 100}%`,
  width: `${6 + (idx % 5)}px`,
  height: `${10 + (idx % 6)}px`,
  color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
  delay: `${((idx % 8) * 0.1).toFixed(2)}s`,
  duration: `${(2.6 + (idx % 5) * 0.35).toFixed(2)}s`,
}));

export function ConfettiBurst() {
  return (
    <div
      id="confetti"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute top-0 rounded-sm"
          style={{
            left: p.left,
            width: p.width,
            height: p.height,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}
