import { useCallback } from "react";
import confetti from "canvas-confetti";

export function useCelebration() {
  const celebrate = useCallback((type: "add" | "complete") => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (type === "complete") {
      const colors = ["#6366f1", "#f59e0b", "#16a34a", "#ec4899"];
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.7 },
        colors,
      });
      // Side bursts for a fuller celebration.
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.8 },
        colors,
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.8 },
        colors,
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
