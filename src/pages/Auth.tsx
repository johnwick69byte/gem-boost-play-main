import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { Gem, Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const { signUp, signIn, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!isLogin && !acceptTerms) {
      toast({
        title: "Terms Required",
        description: "You must accept the terms and conditions to register.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      // Basic validation common rules
      const emailTrimmed = email.trim().toLowerCase();
      const passwordTrimmed = password;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(emailTrimmed)) {
        toast({
          title: "Invalid Email",
          description: "Please enter a valid email address.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      if (isLogin) {
        if (!passwordTrimmed) {
          toast({
            title: "Password Required",
            description: "Please enter your password.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast({
              title: "Login Failed",
              description: "Invalid email or password. Please check your credentials.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Login Failed",
              description: error.message || "An error occurred during login.",
              variant: "destructive",
            });
          }
        } else {
          toast({
            title: "Welcome back! 💎",
            description: "You have successfully logged in.",
          });
          navigate('/');
        }
      } else {
        if (!username.trim()) {
          toast({
            title: "Username Required",
            description: "Please enter a username.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Username validation: 3-20 chars, letters, numbers, underscore, dot, hyphen
        const usernameTrimmed = username.trim();
        const usernameRegex = /^(?![_.-])(?!.*[_.-]{2})[a-zA-Z0-9._-]{3,20}$/;
        if (!usernameRegex.test(usernameTrimmed)) {
          toast({
            title: "Invalid Username",
            description: "Use 3-20 characters: letters, numbers, ., _ or -. No spaces.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Password validation: at least 6 characters
        if (passwordTrimmed.length < 6) {
          toast({
            title: "Weak Password",
            description: "Password must be at least 6 characters long.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Normalize inputs
        const normalizedEmail = emailTrimmed;
        const normalizedUsername = usernameTrimmed;

        // Precheck email availability
        const { data: emailData, error: emailCheckErr } = await (supabase as any).rpc('is_email_available', { _email: normalizedEmail });
        const emailOk: boolean | null = typeof emailData === 'boolean' ? emailData : null;
        if (emailCheckErr) {
          // If RPC not yet deployed, continue without blocking
          console.warn('Email availability check error:', emailCheckErr.message);
        } else if (emailOk === false) {
          toast({
            title: 'Email Already Registered',
            description: 'An account with this email already exists. Try logging in instead.',
            variant: 'destructive',
          });
          setLoading(false);
          return;
        }

        // Precheck username availability
        const { data: usernameData, error: userCheckErr } = await (supabase as any).rpc('is_username_available', { _username: normalizedUsername });
        const usernameOk: boolean | null = typeof usernameData === 'boolean' ? usernameData : null;
        if (userCheckErr) {
          console.warn('Username availability check error:', userCheckErr.message);
        } else if (usernameOk === false) {
          toast({
            title: 'Username Unavailable',
            description: 'This username is already taken. Please choose another.',
            variant: 'destructive',
          });
          setLoading(false);
          return;
        }

        const { error } = await signUp(normalizedEmail, password, normalizedUsername, referralCode || undefined);
        if (error) {
          if (error.message.includes('User already registered')) {
            toast({
              title: "Account Exists",
              description: "An account with this email already exists. Try logging in instead.",
              variant: "destructive",
            });
          } else if (
            /duplicate key value|unique constraint|profiles_username_key/i.test(error.message) ||
            /username.*already/i.test(error.message)
          ) {
            toast({
              title: "Username Unavailable",
              description: "This username is already taken. Please choose another.",
              variant: "destructive",
            });
          } else if (error.message.includes('Password should be at least 6 characters')) {
            toast({
              title: "Weak Password",
              description: "Password must be at least 6 characters long.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Registration Failed",
              description: error.message || "An error occurred during registration.",
              variant: "destructive",
            });
          }
        } else {
          toast({
            title: "Account Created! 🎉",
            description: "Please check your email to verify your account.",
          });
          setIsLogin(true);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setUsername('');
    setReferralCode('');
    setAcceptTerms(false);
    setShowPassword(false);
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    resetForm();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary/20 via-background to-accent/20">
      <Card className="w-full max-w-md card-gradient border border-white/10">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center glow-effect">
              <Gem className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">
            {isLogin ? 'Welcome Back' : 'Join Gems Earning'}
          </CardTitle>
          <CardDescription>
            {isLogin ? 'Sign in to continue earning diamonds' : 'Start your diamond earning journey'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required={!isLogin}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="referralCode">Referral Code (Optional)</Label>
                  <Input
                    id="referralCode"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="Enter referral code"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="terms"
                    checked={acceptTerms}
                    onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                  />
                  <Label htmlFor="terms" className="text-sm">
                    I agree to the Terms and Conditions
                  </Label>
                </div>
              </>
            )}

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 glow-effect"
              disabled={loading}
            >
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex justify-center">
          <Button variant="link" onClick={switchMode}>
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}