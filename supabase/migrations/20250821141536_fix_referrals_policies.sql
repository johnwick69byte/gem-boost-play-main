-- Allow referred users to create referral records
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'referrals'
      AND policyname = 'Referred users can insert referrals'
  ) THEN
    CREATE POLICY "Referred users can insert referrals"
    ON public.referrals
    FOR INSERT
    WITH CHECK (auth.uid() = referred_user_id);
  END IF;
END $$;

-- Allow referrers to read profiles of their referred users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Referrers can view referred profiles'
  ) THEN
    CREATE POLICY "Referrers can view referred profiles"
    ON public.profiles
    FOR SELECT
    USING (
      auth.uid() = user_id
      OR EXISTS (
        SELECT 1
        FROM public.referrals r
        WHERE r.referrer_user_id = auth.uid()
          AND r.referred_user_id = public.profiles.user_id
      )
    );
  END IF;
END $$;
