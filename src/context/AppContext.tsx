import React, { createContext, useContext, useReducer, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

interface AppState {
  diamonds: number;
  timerEndTime: number | null;
  isTimerActive: boolean;
  bonusClicks: number;
  timeReductions: number;
  referralCode: string;
  referrals: Array<{ username: string; diamonds: number }>;
  profile: any;
}

type AppAction =
  | { type: "START_TIMER" }
  | { type: "CLICK_BONUS" }
  | { type: "REDUCE_TIME" }
  | { type: "TIMER_COMPLETE" }
  | { type: "WITHDRAW_DIAMONDS"; amount: number }
  | { type: "ADD_REFERRAL"; referral: { username: string; diamonds: number } }
  | { type: "UPDATE_TIMER"; timeLeft: number }
  | { type: "LOAD_USER_DATA"; payload: any };

const initialState: AppState = {
  diamonds: 0,
  timerEndTime: null,
  isTimerActive: false,
  bonusClicks: 5,
  timeReductions: 8,
  referralCode: "",
  referrals: [],
  profile: null,
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "START_TIMER":
      return {
        ...state,
        diamonds: state.diamonds + 100,
        timerEndTime: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
        isTimerActive: true,
        bonusClicks: 5,
        timeReductions: 8,
      };
    case "CLICK_BONUS":
      if (state.bonusClicks > 0) {
        return {
          ...state,
          diamonds: state.diamonds + 10,
          bonusClicks: state.bonusClicks - 1,
        };
      }
      return state;
    case "REDUCE_TIME":
      if (state.timeReductions > 0 && state.timerEndTime) {
        return {
          ...state,
          timerEndTime: state.timerEndTime - 30 * 60 * 1000, // 30 minutes
          timeReductions: state.timeReductions - 1,
        };
      }
      return state;
    case "TIMER_COMPLETE":
      return {
        ...state,
        isTimerActive: false,
        timerEndTime: null,
      };
    case "WITHDRAW_DIAMONDS":
      return {
        ...state,
        diamonds: Math.max(0, state.diamonds - action.amount),
      };
    case "LOAD_USER_DATA":
      const { profile, session, referrals } = action.payload;
      return {
        ...state,
        profile,
        diamonds: profile?.diamonds || 0,
        referralCode: profile?.referral_code || "",
        timerEndTime: session?.timer_end_time ? new Date(session.timer_end_time).getTime() : null,
        isTimerActive: session?.is_timer_active || false,
        bonusClicks: session?.bonus_clicks ?? 5,
        timeReductions: session?.time_reductions ?? 8,
        referrals: referrals || [],
      };
    default:
      return state;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { user } = useAuth();
  const LOCAL_KEY = 'timer_state_v1';

  // Hydrate from localStorage early (works offline) before Supabase loads
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const snap = JSON.parse(raw);
        dispatch({
          type: 'LOAD_USER_DATA',
          payload: {
            profile: null,
            session: {
              timer_end_time: snap.timerEndTime ? new Date(snap.timerEndTime).toISOString() : null,
              is_timer_active: !!snap.isTimerActive,
              bonus_clicks: typeof snap.bonusClicks === 'number' ? snap.bonusClicks : 5,
              time_reductions: typeof snap.timeReductions === 'number' ? snap.timeReductions : 8,
            },
            referrals: []
          }
        } as any);
      }
    } catch (e) {
      console.error('Local timer hydrate error:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load user data when authenticated
  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  // Save timer state whenever it changes
  useEffect(() => {
    if (user && state.profile) {
      saveTimerState();
    }
  }, [user, state.timerEndTime, state.isTimerActive, state.bonusClicks, state.timeReductions]);

  // Also persist to localStorage so it survives refresh/offline
  useEffect(() => {
    try {
      const snapshot = {
        timerEndTime: state.timerEndTime,
        isTimerActive: state.isTimerActive,
        bonusClicks: state.bonusClicks,
        timeReductions: state.timeReductions,
        updatedAt: Date.now(),
      };
      localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
    } catch (e) {
      // ignore quota errors
    }
  }, [state.timerEndTime, state.isTimerActive, state.bonusClicks, state.timeReductions]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      // Load profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (profileError) {
        console.error('Profile load error:', profileError);
        return;
      }

      // Load timer session
      const { data: session, error: sessionError } = await supabase
        .from('timer_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sessionError) {
        console.error('Session load error:', sessionError);
        return;
      }

      // Load referrals (IDs and earnings)
      const { data: referralsRaw, error: referralsError } = await supabase
        .from('referrals')
        .select('referred_user_id, diamonds_earned')
        .eq('referrer_user_id', user.id);

      if (referralsError) {
        console.error('Referrals load error:', referralsError);
      }

      // Map referred user IDs to usernames via profiles
      let referralsTransformed: Array<{ username: string; diamonds: number }> = [];
      if (referralsRaw && referralsRaw.length > 0) {
        const referredIds = referralsRaw.map((r: any) => r.referred_user_id);
        const { data: referredProfiles, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', referredIds);
        if (profilesError) {
          console.error('Referred profiles load error:', profilesError);
        }
        const usernameById = new Map((referredProfiles || []).map((p: any) => [p.user_id, p.username]));
        referralsTransformed = referralsRaw.map((r: any) => ({
          username: usernameById.get(r.referred_user_id) || 'Unknown',
          diamonds: r.diamonds_earned || 0,
        }));
      }

      // Update state with loaded data
      dispatch({ 
        type: 'LOAD_USER_DATA', 
        payload: {
          profile,
          session,
          referrals: referralsTransformed
        }
      });

    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const saveTimerState = async () => {
    if (!user || !state.profile) return;

    try {
      const { error } = await supabase
        .from('timer_sessions')
        .upsert({
          user_id: user.id,
          timer_end_time: state.timerEndTime ? new Date(state.timerEndTime).toISOString() : null,
          is_timer_active: state.isTimerActive,
          bonus_clicks: state.bonusClicks,
          time_reductions: state.timeReductions
        }, {
          onConflict: 'user_id'
        });

      if (error) {
        console.error('Timer save error:', error);
      }
    } catch (error) {
      console.error('Error saving timer state:', error);
    }
  };

  const updateDiamonds = async (newDiamonds: number) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ diamonds: newDiamonds })
        .eq('user_id', user.id);

      if (error) {
        console.error('Diamonds update error:', error);
        toast({
          title: "Error",
          description: "Failed to update diamonds. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error updating diamonds:', error);
    }
  };

  const enhancedDispatch = (action: any) => {
    dispatch(action);
    
    // Update diamonds in database after state change
    if (!action?.meta?.noSync && (action.type === 'START_TIMER' || action.type === 'CLICK_BONUS' || action.type === 'WITHDRAW_DIAMONDS')) {
      setTimeout(() => {
        if (action.type === 'START_TIMER') {
          updateDiamonds(state.diamonds + 100);
        } else if (action.type === 'CLICK_BONUS') {
          updateDiamonds(state.diamonds + 10);
        } else if (action.type === 'WITHDRAW_DIAMONDS') {
          updateDiamonds(Math.max(0, state.diamonds - action.amount));
        }
      }, 100);
    }
  };

  const value = { state, dispatch: enhancedDispatch };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};