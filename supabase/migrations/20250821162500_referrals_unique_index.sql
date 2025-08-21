-- Ensure no duplicate referral pairs can exist
create unique index if not exists referrals_unique_pair
on public.referrals (referrer_user_id, referred_user_id);
