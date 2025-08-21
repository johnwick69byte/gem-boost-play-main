import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountdownTimer } from "@/components/CountdownTimer";
import { DiamondCounter } from "@/components/DiamondCounter";
import { useApp } from "@/context/AppContext";
import { Play, Gift, Clock } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function Home() {
  const { state, dispatch } = useApp();

  const handleStart = () => {
    if (state.isTimerActive) {
      toast({
        title: "Timer Already Active",
        description: "Please wait for the current session to complete.",
        variant: "destructive",
      });
      return;
    }
    
    dispatch({ type: "START_TIMER" });
    toast({
      title: "Session Started! 💎",
      description: "You earned 100 diamonds! Timer started for 8 hours.",
    });
  };

  const handleBonus = () => {
    if (!state.isTimerActive) {
      toast({
        title: "Start Session First",
        description: "You need to start a session before claiming bonuses.",
        variant: "destructive",
      });
      return;
    }
    
    if (state.bonusClicks <= 0) {
      toast({
        title: "No Bonus Clicks Left",
        description: "Wait for the next session to get more bonus clicks.",
        variant: "destructive",
      });
      return;
    }
    
    dispatch({ type: "CLICK_BONUS" });
    toast({
      title: "Bonus Claimed! ✨",
      description: `+10 diamonds! ${state.bonusClicks - 1} bonus clicks remaining.`,
    });
  };

  const handleReduceTime = () => {
    if (!state.isTimerActive) {
      toast({
        title: "No Active Session",
        description: "You need an active session to reduce time.",
        variant: "destructive",
      });
      return;
    }
    
    if (state.timeReductions <= 0) {
      toast({
        title: "No Time Reductions Left",
        description: "You've used all time reductions for this session.",
        variant: "destructive",
      });
      return;
    }
    
    dispatch({ type: "REDUCE_TIME" });
    toast({
      title: "Time Reduced! ⚡",
      description: `Timer reduced by 30 minutes! ${state.timeReductions - 1} reductions remaining.`,
    });
  };

  return (
    <div className="p-4 pb-20 min-h-screen">
      {/* Header with diamond counter */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Gems Earning</h1>
        <DiamondCounter />
      </div>

      {/* Main timer card */}
      <Card className="p-8 mb-8 text-center card-gradient">
        <CountdownTimer />
      </Card>

      {/* Action buttons */}
      <div className="space-y-4">
        <Button
          onClick={handleStart}
          disabled={state.isTimerActive}
          className="w-full h-16 text-lg font-semibold bg-primary hover:bg-primary/90 glow-effect"
          size="lg"
        >
          <Play className="mr-3 h-6 w-6" />
          {state.isTimerActive ? "Session Active" : "Start Session (+100 💎)"}
        </Button>

        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={handleBonus}
            disabled={!state.isTimerActive || state.bonusClicks <= 0}
            className="h-16 bg-accent hover:bg-accent/90 text-accent-foreground accent-glow"
            size="lg"
          >
            <Gift className="mr-2 h-5 w-5" />
            <div className="text-left">
              <div className="text-sm font-semibold">Bonus +10💎</div>
              <div className="text-xs opacity-80">{state.bonusClicks} left</div>
            </div>
          </Button>

          <Button
            onClick={handleReduceTime}
            disabled={!state.isTimerActive || state.timeReductions <= 0}
            variant="secondary"
            className="h-16 glow-effect"
            size="lg"
          >
            <Clock className="mr-2 h-5 w-5" />
            <div className="text-left">
              <div className="text-sm font-semibold">-30min ⚡</div>
              <div className="text-xs opacity-80">{state.timeReductions} left</div>
            </div>
          </Button>
        </div>
      </div>

      {/* Status info */}
      <Card className="p-4 mt-6 card-gradient">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-primary">{state.diamonds}</div>
            <div className="text-xs text-muted-foreground">Total Diamonds</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-accent">{state.bonusClicks}</div>
            <div className="text-xs text-muted-foreground">Bonus Clicks</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-secondary-foreground">{state.timeReductions}</div>
            <div className="text-xs text-muted-foreground">Time Reductions</div>
          </div>
        </div>
      </Card>
    </div>
  );
}