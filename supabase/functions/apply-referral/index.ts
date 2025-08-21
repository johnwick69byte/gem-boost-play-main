// Supabase Edge Function: apply-referral
// Applies a referral code for the authenticated user.
// Verifies the caller via anon client + Authorization header,
// then uses service role to lookup referrer and insert into referrals.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2?dts";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !serviceKey || !anonKey) {
    console.error("Missing function secrets: ", { hasUrl: !!supabaseUrl, hasServiceKey: !!serviceKey, hasAnon: !!anonKey });
    return new Response(JSON.stringify({ error: "Server not configured (missing secrets)" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let code: string | undefined;
  try {
    const body = await req.json().catch(() => ({}));
    code = typeof body?.code === "string" ? body.code : undefined;
  } catch (_) {
    // ignore
  }

  const codeNormalized = (code || "").trim();
  if (!codeNormalized) {
    return new Response(JSON.stringify({ error: "Missing referral code" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const authClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const adminClient = createClient(supabaseUrl, serviceKey);

  // Identify caller
  const { data: userData, error: userErr } = await authClient.auth.getUser();
  if (userErr || !userData?.user) {
    console.error("getUser error:", userErr);
    return new Response(JSON.stringify({ error: userErr?.message || "No user" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const referredId = userData.user.id;

  // Find referrer by code (case-insensitive)
  const { data: refProfile, error: refErr } = await adminClient
    .from("profiles")
    .select("user_id, referral_code")
    .ilike("referral_code", codeNormalized)
    .maybeSingle();
  if (refErr) {
    console.error("referrer lookup error:", refErr);
    return new Response(JSON.stringify({ error: refErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!refProfile?.user_id) {
    // Invalid code: no-op for idempotency
    return new Response(JSON.stringify({ success: true, note: "invalid code" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const referrerId = refProfile.user_id as string;
  if (referrerId === referredId) {
    return new Response(JSON.stringify({ error: "Self referral not allowed" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Create referral row idempotently
  const { error: upsertErr } = await adminClient
    .from("referrals")
    .insert({ referrer_user_id: referrerId, referred_user_id: referredId })
    .select("id");

  if (upsertErr) {
    // Treat duplicates as success
    if (typeof upsertErr.message === "string" && /duplicate key value|unique/i.test(upsertErr.message)) {
      return new Response(JSON.stringify({ success: true, note: "already exists" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("referral insert error:", upsertErr);
    return new Response(JSON.stringify({ error: upsertErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
