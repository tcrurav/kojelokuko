import { memo, useEffect, useState } from "react";
import { tr } from "../i18n";

const colors = ["#c3ed77", "#ffcb55", "#ff7799", "#63dcff", "#ad93ff", "#fff"];

const Rain = memo(function Rain() {
  const [pieces] = useState(() =>
    Array.from({ length: 144 }, (_, i) => ({
      left: (((i * 37) % 144) / 144) * 100 + "%",
      backgroundColor: colors[i % colors.length],
      animationDuration: 3 + Math.random() * 3 + "s",
      animationDelay: -Math.random() * 6 + "s",
      width: 7 + Math.random() * 9 + "px",
    })),
  );
  return (
    <div className="podium-confetti" aria-hidden="true">
      {pieces.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
});

export function PodiumConfetti() {
  const [motion] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)"),
  );
  const [active, setActive] = useState(() => !motion.matches);
  useEffect(() => {
    const update = () => setActive(!motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [motion]);

  return (
    <>
      {active && <Rain />}
      <button
        type="button"
        className="secondary"
        onClick={() => setActive(!active)}
      >
        {active ? tr("Detener confeti") : tr("Activar confeti")}
      </button>
    </>
  );
}
