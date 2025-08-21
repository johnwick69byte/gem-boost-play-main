-- Referral bonus on withdrawal
-- Deducts diamonds from the caller (auth.uid()), credits 10% to their referrer, and records the withdrawal amount on referrals.diamonds_earned.

CREATE OR REPLACE FUNCTION public.process_withdrawal(p_amount INTEGER)
RETURNS TABLE(success BOOLEAN, bonus_given INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_current INTEGER;
  v_referrer UUID;
  v_bonus INTEGER := 0;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid amount';
  END IF;

  -- Ensure user exists and has enough diamonds
  SELECT diamonds INTO v_current FROM public.profiles WHERE user_id = v_user_id FOR UPDATE;
  IF v_current IS NULL THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;
  IF v_current < p_amount THEN
    RAISE EXCEPTION 'Insufficient diamonds';
  END IF;

  -- Deduct from withdrawing user
  UPDATE public.profiles
  SET diamonds = diamonds - p_amount
  WHERE user_id = v_user_id;

  -- Find referrer
  SELECT referrer_user_id INTO v_referrer
  FROM public.referrals
  WHERE referred_user_id = v_user_id
  LIMIT 1;

  IF v_referrer IS NOT NULL THEN
    v_bonus := FLOOR(p_amount * 0.10);

    -- Credit bonus to referrer
    UPDATE public.profiles
    SET diamonds = diamonds + v_bonus
    WHERE user_id = v_referrer;

    -- Track total withdrawals for this referred user
    UPDATE public.referrals
    SET diamonds_earned = diamonds_earned + p_amount
    WHERE referred_user_id = v_user_id
      AND referrer_user_id = v_referrer;
  END IF;

  RETURN QUERY SELECT TRUE, v_bonus;
END;
$$;
