import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const authHeader = req.headers.get("Authorization") || "";
  const accessToken = authHeader.replace(/^Bearer\\s+/i, "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const resendKey = Deno.env.get("RESEND_API_KEY") || "";
  const fromEmail = Deno.env.get("COMMON_GROUND_FROM_EMAIL") || "";
  if (!accessToken || !supabaseUrl || !anonKey || !serviceKey || !resendKey || !fromEmail) {
    return Response.json({ error: "Email delivery is not configured." }, { status: 503 });
  }

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(accessToken);
  if (userError || !userData.user) return Response.json({ error: "Unauthorized." }, { status: 401 });

  let body: { request_id?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body.request_id) return Response.json({ error: "Missing request id." }, { status: 400 });

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: request, error: requestError } = await admin.from("friend_requests")
    .select("id,sender_id,receiver_id,status")
    .eq("id", body.request_id).maybeSingle();
  if (requestError || !request || request.sender_id !== userData.user.id || request.status !== "pending") {
    return Response.json({ error: "Request not found." }, { status: 404 });
  }

  const [{ data: sender }, { data: recipient }] = await Promise.all([
    admin.from("profiles").select("display_name").eq("id", request.sender_id).maybeSingle(),
    admin.auth.admin.getUserById(request.receiver_id)
  ]);
  const email = recipient.user?.email;
  if (!email) return Response.json({ error: "Recipient email unavailable." }, { status: 404 });

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: fromEmail,
      to: [email],
      subject: "You have a new CommonGround friend request",
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>New friend request</h2><p>${escapeHtml(sender?.display_name || "A CommonGround member")} sent you a friend request.</p><p>Sign in to CommonGround to review it.</p></div>`
    })
  });
  if (!response.ok) return Response.json({ error: "Email provider rejected the message." }, { status: 502 });
  return Response.json({ success: true });
});

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
}
