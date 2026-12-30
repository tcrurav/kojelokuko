import { useEffect, useRef } from "react";

const colors = ["#c3ed77", "#ffcb55", "#ff7799", "#63dcff", "#ad93ff", "#fff"];

export function PodiumConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || motion.matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.hidden = false;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);

    const pieces = Array.from(
      { length: Math.min(180, Math.ceil(width / 6)) },
      (_, i) => ({
        side: i % 2 ? 1 : -1,
        delay: Math.random() * 0.55,
        speed: 0.12 + Math.random() * 0.72,
        lift: 1.1 + Math.random() * 0.48,
        spin: 4 + Math.random() * 8,
        size: 6 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)],
      }),
    );

    let frame: number;
    const start = performance.now();
    function stop() {
      cancelAnimationFrame(frame);
      canvas!.hidden = true;
    }
    const draw = (now: number) => {
      const elapsed = (now - start) / 1000;
      if (elapsed >= 4) return stop();
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = Math.min(1, 4 - elapsed);
      for (const p of pieces) {
        const t = elapsed - p.delay;
        if (t < 0) continue;
        const angle = p.spin * t;
        const distance = width * p.speed * (1 - Math.exp(-1.6 * t));
        const x =
          (p.side === 1 ? 0 : width) + p.side * distance + 12 * Math.sin(angle);
        const y = height * (0.78 - p.lift * t + 0.54 * t * t);
        if (y > height + 15) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle * p.side);
        ctx.scale(1, Math.cos(angle * 0.7));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    motion.addEventListener("change", stop);
    return () => {
      motion.removeEventListener("change", stop);
      stop();
    };
  }, []);

  return (
    <canvas ref={ref} className="podium-confetti" aria-hidden="true" hidden />
  );
}
