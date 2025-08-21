import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useApp } from "@/context/AppContext";
import { CreditCard, AlertTriangle, Banknote } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import diamondIcon from "@/assets/diamond-icon.png";
import { supabase } from "@/integrations/supabase/client";

const withdrawPackages = [
  { diamonds: 5000, inr: 40 },
  { diamonds: 10000, inr: 80 },
  { diamonds: 15000, inr: 120 },
  { diamonds: 20000, inr: 160 },
  { diamonds: 25000, inr: 200 },
];

export default function Withdraw() {
  const { state, dispatch } = useApp();
  const [selectedPackage, setSelectedPackage] = useState<typeof withdrawPackages[0] | null>(null);
  const [upiId, setUpiId] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  const handlePackageSelect = (pkg: typeof withdrawPackages[0]) => {
    if (state.diamonds < pkg.diamonds) {
      toast({
        title: "Insufficient Diamonds",
        description: `You need ${pkg.diamonds} diamonds but only have ${state.diamonds}.`,
        variant: "destructive",
      });
      return;
    }
    setSelectedPackage(pkg);
  };

  const handleWithdraw = async () => {
    if (!selectedPackage) return;
    
    if (!upiId.trim()) {
      toast({
        title: "UPI ID Required",
        description: "Please enter your UPI ID",
        variant: "destructive",
      });
      return;
    }
    
    if (!acceptTerms) {
      toast({
        title: "Accept Terms",
        description: "Please accept the terms and conditions",
        variant: "destructive",
      });
      return;
    }

    if (state.diamonds < selectedPackage.diamonds) {
      toast({
        title: "Insufficient Diamonds",
        description: "You don't have enough diamonds for this withdrawal.",
        variant: "destructive",
      });
      return;
    }
    try {
      // Call server RPC to process withdrawal and referral bonus
      const { data, error } = await (supabase as any).rpc('process_withdrawal', { p_amount: selectedPackage.diamonds });
      if (error) {
        toast({
          title: "Withdrawal Failed",
          description: error.message || "Unable to process withdrawal.",
          variant: "destructive",
        });
        return;
      }

      const bonusGiven = Array.isArray(data) && data[0] && typeof data[0].bonus_given === 'number' ? data[0].bonus_given : 0;

      // Update local UI without triggering DB sync (server already updated)
      (dispatch as any)({ type: "WITHDRAW_DIAMONDS", amount: selectedPackage.diamonds, meta: { noSync: true } });

      toast({
        title: "Withdrawal Requested! 🎉",
        description: `₹${selectedPackage.inr} submitted to ${upiId}${bonusGiven ? ` • Your referrer earned ${bonusGiven} bonus diamonds` : ''}`,
      });
    } catch (e: any) {
      toast({
        title: "Withdrawal Error",
        description: e?.message || "Unexpected error.",
        variant: "destructive",
      });
      return;
    }
    
    // Reset form
    setSelectedPackage(null);
    setUpiId("");
    setAcceptTerms(false);
  };

  const getAfterFeeAmount = (inr: number) => (inr * 0.7).toFixed(0);

  return (
    <div className="p-4 pb-20 min-h-screen">
      <div className="flex items-center gap-2 mb-6">
        <CreditCard className="h-6 w-6 text-accent" />
        <h1 className="text-2xl font-bold">Withdraw Diamonds</h1>
      </div>

      {/* Current balance */}
      <Card className="p-6 mb-6 text-center card-gradient">
        <h2 className="text-lg font-semibold mb-2">Your Balance</h2>
        <div className="flex items-center justify-center gap-2 text-4xl font-bold text-primary">
          <img src={diamondIcon} alt="Diamond" className="w-8 h-8 diamond-shine" />
          {state.diamonds.toLocaleString()}
        </div>
      </Card>

      {!selectedPackage ? (
        /* Packages selection */
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Choose Withdrawal Package</h3>
          {withdrawPackages.map((pkg) => (
            <Card
              key={pkg.diamonds}
              className={`p-4 cursor-pointer transition-all card-gradient hover:glow-effect ${
                state.diamonds < pkg.diamonds ? "opacity-50" : ""
              }`}
              onClick={() => handlePackageSelect(pkg)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src={diamondIcon} alt="Diamond" className="w-6 h-6" />
                  <span className="text-xl font-bold">{pkg.diamonds.toLocaleString()}</span>
                  <span className="text-muted-foreground">diamonds</span>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-accent flex items-center gap-1">
                    <Banknote className="h-5 w-5" />
                    ₹{pkg.inr}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    After 30% fee: ₹{getAfterFeeAmount(pkg.inr)}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* Withdrawal form */
        <div className="space-y-6">
          <Card className="p-6 card-gradient">
            <h3 className="text-lg font-semibold mb-4">Withdrawal Details</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <span>Diamonds:</span>
                <span className="font-bold">{selectedPackage.diamonds.toLocaleString()}</span>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <span>Amount:</span>
                <span className="font-bold text-accent">₹{selectedPackage.inr}</span>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <span>After 30% Fee:</span>
                <span className="font-bold text-primary">₹{getAfterFeeAmount(selectedPackage.inr)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 card-gradient border-amber-500/20">
            <div className="flex items-center gap-2 mb-3 text-amber-500">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-semibold">Important Notice</span>
            </div>
            <p className="text-sm text-muted-foreground">
              30% withdrawal fee applies to all transactions. Processing time: 24-48 hours.
            </p>
          </Card>

          <div className="space-y-4">
            <div>
              <Label htmlFor="upi">UPI ID</Label>
              <Input
                id="upi"
                type="text"
                placeholder="yourname@paytm"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="terms"
                checked={acceptTerms}
                onCheckedChange={(checked) => setAcceptTerms(checked === true)}
              />
              <Label htmlFor="terms" className="text-sm">
                I accept the terms and conditions for withdrawal
              </Label>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setSelectedPackage(null)}
                variant="outline"
                className="flex-1"
              >
                Back
              </Button>
              <Button
                onClick={handleWithdraw}
                disabled={!upiId.trim() || !acceptTerms}
                className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground accent-glow"
              >
                Submit Withdrawal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}