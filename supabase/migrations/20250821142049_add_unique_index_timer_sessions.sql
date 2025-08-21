-- Ensure upsert works on timer_sessions by making user_id unique
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' AND indexname = 'timer_sessions_user_id_key'
  ) THEN
    CREATE UNIQUE INDEX timer_sessions_user_id_key ON public.timer_sessions(user_id);
  END IF;
END $$;
