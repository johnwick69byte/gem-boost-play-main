import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { Clock } from "lucide-react";

export const CountdownTimer = () => {
  const { state, dispatch } = useApp();
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    if (!state.timerEndTime || !state.isTimerActive) {
      setTimeLeft("00:00:00");
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = state.timerEndTime! - now;

      if (diff <= 0) {
        dispatch({ type: "TIMER_COMPLETE" });
        setTimeLeft("00:00:00");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft(
        `${hours.toString().padStart(2, "0")}:${minutes
          .toString()
          .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [state.timerEndTime, state.isTimerActive]);

  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-2 mb-2">
        <Clock className="h-8 w-8 text-primary" />
        <span className="text-lg font-semibold">Time Remaining</span>
      </div>
      <div className="text-6xl font-bold text-primary tracking-wide font-mono glow-effect">
        {timeLeft}
      </div>
    </div>
  );
};