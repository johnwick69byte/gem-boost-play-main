import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string, referralCode?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // one-shot guard to avoid double invocation across initial session and auth state change
  const referralAppliedRef = useRef(false);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.debug('[auth] onAuthStateChange event:', event, 'user?', !!session?.user);
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
        // If user just signed in and there is a pending referral code, process it now
        if (session?.user) {
          if (!referralAppliedRef.current) {
            const urlCode = new URL(window.location.href).searchParams.get('ref') || undefined;
            const pendingCodeLocal = localStorage.getItem('pending_referral_code') || undefined;
            const pendingCodeMeta = (session.user.user_metadata as any)?.referral_code_pending as string | undefined;
            const code = (pendingCodeLocal || pendingCodeMeta || urlCode || '').trim();
            console.debug('[referral] onAuthStateChange code sources:', { hasLocal: !!pendingCodeLocal, hasMeta: !!pendingCodeMeta, hasUrl: !!urlCode, code });
            if (code) {
              referralAppliedRef.current = true;
              handleReferral(code).finally(() => {
                if (pendingCodeLocal) localStorage.removeItem('pending_referral_code');
              });
            } else {
              console.debug('[referral] no code found on onAuthStateChange; will not invoke');
            }
          }
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.debug('[auth] getSession resolved. user?', !!session?.user);
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        // One-shot guard to ensure we don't invoke twice
        if (!referralAppliedRef.current) {
          const urlCode = new URL(window.location.href).searchParams.get('ref') || undefined;
          const pendingCodeLocal = localStorage.getItem('pending_referral_code') || undefined;
          const pendingCodeMeta = (session.user.user_metadata as any)?.referral_code_pending as string | undefined;
          const code = (pendingCodeLocal || pendingCodeMeta || urlCode || '').trim();
          console.debug('[referral] getSession code sources:', { hasLocal: !!pendingCodeLocal, hasMeta: !!pendingCodeMeta, hasUrl: !!urlCode, code });
          if (code) {
            referralAppliedRef.current = true;
            handleReferral(code).finally(() => {
              if (pendingCodeLocal) localStorage.removeItem('pending_referral_code');
            });
          } else {
            console.debug('[referral] no code found on getSession; will not invoke');
          }
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, username: string, referralCode?: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            username,
            // store pending referral in metadata to survive device/browser change
            referral_code_pending: referralCode || null
          }
        }
      });

      // Store referral code locally as well to process once the user actually signs in (after email verification)
      if (!error && referralCode) {
        localStorage.setItem('pending_referral_code', referralCode);
      }

      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Error",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleReferral = async (referralCode: string) => {
    try {
      // small delay to ensure session/auth header is fully ready
      await new Promise((r) => setTimeout(r, 300));
      console.debug('[referral] invoking edge function with code', referralCode);
      // Apply referral by calling provided Edge Function URL directly
      const { data: sess } = await supabase.auth.getSession();
      const accessToken = sess.session?.access_token;
      const url = 'https://hbrazgmobmyktlaisjuh.supabase.co/functions/v1/clever-task';

      const invoke = async () => fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: referralCode })
      });

      let resp = await invoke();
      if (resp.status === 401) {
        console.warn('[referral] first invoke returned 401, retrying once...');
        await new Promise((r) => setTimeout(r, 400));
        resp = await invoke();
      }

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({} as any));
        const message = body?.error || resp.statusText;
        if (typeof message === 'string' && /self referral/i.test(message)) {
          toast({ title: 'Invalid referral', description: 'You cannot use your own referral code.', variant: 'destructive' });
        } else {
          console.error('[referral] edge call failed:', resp.status, message);
        }
        return;
      }

      const okBody = await resp.json().catch(() => ({}));
      console.debug('[referral] edge call success', okBody);
      // Clear pending metadata to avoid future re-invocations
      try {
        await supabase.auth.updateUser({ data: { referral_code_pending: null } });
      } catch (metaErr) {
        console.warn('[referral] failed clearing referral_code_pending metadata', metaErr);
      }
    } catch (error) {
      console.error('Referral handling error:', error);
    }
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};