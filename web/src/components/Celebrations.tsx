import { useCallback } from "react";
import confetti from "canvas-confetti";

export function useCelebration() {
  const celebrate = useCallback((type: "add" | "complete") => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (type === "complete") {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: ["#6366f1", "#f59e0b", "#16a34a", "#ec4899"],
      });
    } else {
      confetti({
        particleCount: 40,
        spread: 45,
        origin: { y: 0.8 },
        colors: ["#6366f1", "#f59e0b"],
        startVelocity: 20,
      });
    }
  }, []);

  return celebrate;
}
