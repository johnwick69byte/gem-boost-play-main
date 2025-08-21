-- RPCs to precheck username and email availability during signup
-- These run as SECURITY DEFINER and are safe to call from the client

-- Username availability
CREATE OR REPLACE FUNCTION public.is_username_available(_username TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  exists_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO exists_count
  FROM public.profiles
  WHERE username = _username;

  RETURN exists_count = 0;
END;
$$;

-- Email availability (based on profiles; profiles are created for all existing users)
CREATE OR REPLACE FUNCTION public.is_email_available(_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  exists_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO exists_count
  FROM public.profiles
  WHERE email = _email;

  RETURN exists_count = 0;
END;
$$;
