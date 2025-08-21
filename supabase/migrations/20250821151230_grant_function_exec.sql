-- Allow authenticated users to call server-side RPCs
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'delete_my_account_data') THEN
    GRANT EXECUTE ON FUNCTION public.delete_my_account_data() TO authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'process_withdrawal') THEN
    GRANT EXECUTE ON FUNCTION public.process_withdrawal(p_amount integer) TO authenticated;
  END IF;
END $$;
