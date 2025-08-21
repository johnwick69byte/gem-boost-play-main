import { Gem } from "lucide-react";
import { useApp } from "@/context/AppContext";
import diamondIcon from "@/assets/diamond-icon.png";

export const DiamondCounter = () => {
  const { state } = useApp();

  return (
    <div className="flex items-center gap-2 px-4 py-2 rounded-full card-gradient border glow-effect">
      <img src={diamondIcon} alt="Diamond" className="w-6 h-6 diamond-shine" />
      <span className="font-bold text-lg text-accent">
        {state.diamonds.toLocaleString()}
      </span>
    </div>
  );
};