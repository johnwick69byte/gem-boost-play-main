-- Make referral code matching case-insensitive and whitespace-tolerant
create or replace function public.apply_referral(p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_referrer uuid;
  v_user uuid := auth.uid();
  v_code text := nullif(trim(p_code), '');
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  if v_code is null then
    return;
  end if;

  -- Find referrer by referral_code (case-insensitive)
  select user_id into v_referrer
  from profiles
  where lower(referral_code) = lower(v_code)
  limit 1;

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
