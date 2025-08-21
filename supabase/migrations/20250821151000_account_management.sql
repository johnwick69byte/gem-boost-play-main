-- Delete my account data (app tables only)
-- SECURITY DEFINER so it can bypass RLS to clean up user's rows safely
CREATE OR REPLACE FUNCTION public.delete_my_account_data()
RETURNS TABLE(success boolean)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  -- Remove referral links where user is referrer or referred
  DELETE FROM public.referrals WHERE referrer_user_id = v_uid OR referred_user_id = v_uid;
  -- Remove timer session
  DELETE FROM public.timer_sessions WHERE user_id = v_uid;
  -- Remove profile
  DELETE FROM public.profiles WHERE user_id = v_uid;

  RETURN QUERY SELECT true;
END;
$$;

-- Optional: revoke future access by creating a tombstone table (not implemented here)
