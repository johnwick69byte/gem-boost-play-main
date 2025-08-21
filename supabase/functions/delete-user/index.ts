// Supabase Edge Function: delete-user
// Deletes the authenticated user's Auth identity using the service role.
// Requires setting SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars for the function runtime.

// Use ?dts to provide TypeScript types in Deno runtime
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

  // Use anon client with caller's Authorization header to resolve user
  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  // Service role client for admin deletion (no end-user auth header)
  const adminClient = createClient(supabaseUrl, serviceKey);

  // Verify caller and get user id
  const { data: userData, error: userErr } = await authClient.auth.getUser();
  if (userErr || !userData?.user) {
    console.error("getUser error:", userErr);
    return new Response(JSON.stringify({ error: userErr?.message || "No user" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const userId = userData.user.id;

  // Delete the Auth user using Admin API
  const { error: delErr } = await adminClient.auth.admin.deleteUser(userId);
  if (delErr) {
    // If the user is already gone, consider it success (idempotent delete)
    if (typeof delErr.message === 'string' && delErr.message.toLowerCase().includes('not found')) {
      return new Response(JSON.stringify({ success: true, note: 'already deleted' }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    console.error("admin.deleteUser error:", delErr);
    return new Response(JSON.stringify({ error: delErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
