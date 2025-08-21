-- Create a secure RPC to apply a referral code without exposing cross-user reads
-- This avoids RLS issues when the referred user tries to lookup the referrer profile

create or replace function public.apply_referral(p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_referrer uuid;
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  -- Find referrer by referral_code
  select user_id into v_referrer
  from profiles
  where referral_code = p_code;

  -- If no such code, do nothing
  if v_referrer is null then
    return;
  end if;

  -- Prevent self-referral
  if v_referrer = v_user then
    raise exception 'Self referral not allowed';
  end if;

  -- Idempotency: if already referred, do nothing
  if exists (
    select 1 from referrals
    where referrer_user_id = v_referrer
      and referred_user_id = v_user
  ) then
    return;
  end if;

  insert into referrals(referrer_user_id, referred_user_id)
  values (v_referrer, v_user);
end;
$$;

-- Grant execute to authenticated users
grant execute on function public.apply_referral(p_code text) to authenticated;
