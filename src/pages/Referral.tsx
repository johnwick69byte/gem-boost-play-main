import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useApp } from "@/context/AppContext";
import { Copy, Users, Gift } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import diamondIcon from "@/assets/diamond-icon.png";

export default function Referral() {
  const { state } = useApp();

  const handleCopyReferralCode = () => {
    navigator.clipboard.writeText(state.referralCode);
    toast({
      title: "Copied! 📋",
      description: "Referral code copied to clipboard",
    });
  };

  const totalReferralEarnings = state.referrals.reduce((sum, ref) => sum + ref.diamonds, 0);

  return (
    <div className="p-4 pb-20 min-h-screen">
      <div className="flex items-center gap-2 mb-6">
        <Users className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Referral Program</h1>
      </div>

      {/* Referral code card */}
      <Card className="p-6 mb-6 card-gradient">
        <div className="text-center mb-4">
          <h2 className="text-lg font-semibold mb-2">Your Referral Code</h2>
          <div className="flex items-center justify-center gap-2 p-4 bg-muted rounded-lg">
            <span className="text-2xl font-bold text-primary font-mono">{state.referralCode}</span>
            <Button
              onClick={handleCopyReferralCode}
              size="sm"
              variant="outline"
              className="glow-effect"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="text-center text-sm text-muted-foreground">
          Share your code and earn 10% of your referrals' withdrawals!
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card className="p-4 text-center card-gradient">
          <div className="text-2xl font-bold text-accent">{state.referrals.length}</div>
          <div className="text-sm text-muted-foreground">Total Referrals</div>
        </Card>
        <Card className="p-4 text-center card-gradient">
          <div className="text-2xl font-bold text-primary flex items-center justify-center gap-1">
            <img src={diamondIcon} alt="Diamond" className="w-5 h-5" />
            {(totalReferralEarnings * 0.1).toFixed(0)}
          </div>
          <div className="text-sm text-muted-foreground">Earned from Referrals</div>
        </Card>
      </div>

      {/* Referrals list */}
      <Card className="p-6 card-gradient">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Gift className="h-5 w-5 text-accent" />
          Your Referrals
        </h3>
        
        {state.referrals.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No referrals yet</p>
            <p className="text-sm">Share your code to start earning!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {state.referrals.map((referral, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <div>
                  <div className="font-semibold text-foreground">{referral.username}</div>
                  <div className="text-sm text-muted-foreground">
                    You earned: {(referral.diamonds * 0.1).toFixed(0)} diamonds
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-accent font-semibold">
                    <img src={diamondIcon} alt="Diamond" className="w-4 h-4" />
                    {referral.diamonds}
                  </div>
                  <div className="text-xs text-muted-foreground">Total diamonds</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Info */}
      <Card className="p-4 mt-6 card-gradient border-accent/20">
        <h4 className="font-semibold text-accent mb-2">How it works:</h4>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>• Share your referral code with friends</li>
          <li>• When they withdraw diamonds, you get 10% bonus</li>
          <li>• Unlimited referrals, unlimited earnings!</li>
        </ul>
      </Card>
    </div>
  );
}