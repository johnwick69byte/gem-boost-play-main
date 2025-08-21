-- Allow referrers to read their own referral rows
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'referrals'
      AND policyname = 'Referrers can view their referrals'
  ) THEN
    CREATE POLICY "Referrers can view their referrals"
    ON public.referrals
    FOR SELECT
    USING (referrer_user_id = auth.uid());
  END IF;
END $$;
