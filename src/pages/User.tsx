import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { User as UserIcon, Lock, MessageCircle, FileText, LogOut, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/context/AppContext";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function User() {
  const { signOut, user } = useAuth();
  const { state } = useApp();

  const [pwdOpen, setPwdOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const openChangePassword = () => setPwdOpen(true);

  const submitChangePassword = async () => {
    if (password.length < 6) {
      toast({ title: "Invalid password", description: "Must be at least 6 characters.", variant: "destructive" });
      return;
    }
    if (password !== confirm) {
      toast({ title: "Passwords do not match", description: "Please re-enter.", variant: "destructive" });
      return;
    }
    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast({ title: "Password updated" });
      setPwdOpen(false);
      setPassword("");
      setConfirm("");
    } catch (e: any) {
      toast({ title: "Update failed", description: e?.message || "Unable to update password.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleContactUs = () => {
    toast({
      title: "Contact Support",
      description: "Email us at support@gemsapp.com for assistance.",
    });
  };

  const handleTermsConditions = () => {
    toast({
      title: "Terms & Conditions",
      description: "Terms and conditions will be displayed here.",
    });
  };

  const handleLogout = async () => {
    await signOut();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out.",
    });
  };

  const confirmDelete = async () => {
    let deleted = false;
    try {
      setLoading(true);
      const { error } = await (supabase as any).rpc('delete_my_account_data');
      if (error) throw error;
      // Also delete the Auth identity so the user cannot log in again
      const { data: fnData, error: fnError } = await supabase.functions.invoke('delete-user');
      if (fnError) {
        // Still proceed to sign out; inform user admin deletion may be pending
        console.error('delete-user function error:', fnError);
        toast({ title: "Account deletion failed", description: fnError.message || "Please try again after a minute.", variant: "destructive" });
        return; // hard-fail: do not sign out
      } else {
        toast({ title: "Account deleted", description: "Your account and login have been removed." });
        deleted = true;
      }
    } catch (e: any) {
      toast({ title: "Delete failed", description: e?.message || "Unable to delete account.", variant: "destructive" });
    } finally {
      setDelOpen(false);
      setLoading(false);
      if (deleted) {
        await signOut();
      }
    }
  };

  return (
    <div className="p-4 pb-20 min-h-screen">
      <div className="flex items-center gap-2 mb-6">
        <UserIcon className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Profile</h1>
      </div>

      {/* User info */}
      <Card className="p-6 mb-6 card-gradient">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center glow-effect">
            <UserIcon className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-xl font-bold">{state.profile?.username || 'User'}</h2>
            <p className="text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </Card>

      {/* Menu options */}
      <div className="space-y-3">
        <Card className="card-gradient">
          <Button
            onClick={openChangePassword}
            variant="ghost"
            className="w-full justify-start p-6 h-auto"
          >
            <Lock className="h-5 w-5 mr-3 text-muted-foreground" />
            <div className="text-left">
              <div className="font-semibold">Change Password</div>
              <div className="text-sm text-muted-foreground">Update your account password</div>
            </div>
          </Button>
        </Card>

        <Card className="card-gradient">
          <Button
            onClick={handleContactUs}
            variant="ghost"
            className="w-full justify-start p-6 h-auto"
          >
            <MessageCircle className="h-5 w-5 mr-3 text-muted-foreground" />
            <div className="text-left">
              <div className="font-semibold">Contact Us</div>
              <div className="text-sm text-muted-foreground">Get help and support</div>
            </div>
          </Button>
        </Card>

        <Card className="card-gradient">
          <Button
            onClick={handleTermsConditions}
            variant="ghost"
            className="w-full justify-start p-6 h-auto"
          >
            <FileText className="h-5 w-5 mr-3 text-muted-foreground" />
            <div className="text-left">
              <div className="font-semibold">Terms & Conditions</div>
              <div className="text-sm text-muted-foreground">Read our terms of service</div>
            </div>
          </Button>
        </Card>

        <Card className="card-gradient border-destructive/20">
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start p-6 h-auto text-destructive hover:text-destructive"
          >
            <LogOut className="h-5 w-5 mr-3" />
            <div className="text-left">
              <div className="font-semibold">Logout</div>
              <div className="text-sm text-muted-foreground">Sign out of your account</div>
            </div>
          </Button>
        </Card>

        <Card className="card-gradient border-destructive/20">
          <Button
            onClick={() => setDelOpen(true)}
            variant="ghost"
            className="w-full justify-start p-6 h-auto text-destructive hover:text-destructive"
          >
            <Trash2 className="h-5 w-5 mr-3" />
            <div className="text-left">
              <div className="font-semibold">Delete Account</div>
              <div className="text-sm text-muted-foreground">Permanently delete your data</div>
            </div>
          </Button>
        </Card>
      </div>

      {/* App info */}
      <Card className="p-4 mt-6 card-gradient">
        <div className="text-center text-sm text-muted-foreground">
          <p>Gems Earning App v1.0</p>
          <p className="mt-1">Made with ❤️ for diamond hunters</p>
        </div>
      </Card>
      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm Password</Label>
              <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPwdOpen(false)} disabled={loading}>Cancel</Button>
            <Button onClick={submitChangePassword} disabled={loading}>Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={delOpen} onOpenChange={setDelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete account?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes your profile, timer sessions, and referrals. You will be signed out. This does not delete your auth identity; contact support if you also want your login removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={loading} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}