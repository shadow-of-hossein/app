import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

const allowedLanguages = new Set(["en","fa","de","fr","es","it","pt","ru","ar","ja","ko","zh"]);
const cleanList = (value: unknown, max = 20) =>
  Array.isArray(value) ? value.filter((x): x is string => typeof x === "string").map(x => x.trim()).filter(Boolean).slice(0, max) : [];

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const importSecret = process.env.CHATGPT_IMPORT_SECRET;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!importSecret || !serviceRoleKey) return NextResponse.json({ error: "ChatGPT import connection is not configured." }, { status: 503 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const supabase = createClient(url, key, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: auth, error: authError } = await supabase.auth.getUser(token);
  if (authError || !auth.user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

  const rawBody = await request.text();
  const suppliedSignature = request.headers.get("x-cg-signature") || "";
  const expectedSignature = createHmac("sha256", importSecret).update(rawBody).digest();
  let receivedSignature: Buffer;
  try { receivedSignature = Buffer.from(suppliedSignature, "hex"); } catch { return NextResponse.json({ error: "Invalid signature." }, { status: 401 }); }
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(receivedSignature, expectedSignature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }

  const displayName = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 40) : "";
  const ageYears = typeof body.age_years === "number" && Number.isInteger(body.age_years) && body.age_years >= 13 && body.age_years <= 120 ? body.age_years : null;
  if (!displayName || ageYears === null || body.consent_to_age_matching !== true) return NextResponse.json({ error: "Explicit display name, valid age and consent to age-based matching are required." }, { status: 400 });
  const ageGroup = ageYears < 18 ? "under_18" : "18_plus";

  const rawLanguage = typeof body.ui_language === "string" ? body.ui_language.toLowerCase().slice(0, 2) : "en";
  const profile = {
    id: auth.user.id,
    display_name: displayName,
    age_group: ageGroup,
    age_years: ageYears,
    preferred_age_min: ageYears,
    preferred_age_max: ageYears,
    age_group_source: "chatgpt_context",
    age_group_status: "inferred",
    country_code: typeof body.country_code === "string" ? body.country_code.slice(0, 12) : "OTHER",
    ui_language: allowedLanguages.has(rawLanguage) ? rawLanguage : "en",
    languages: cleanList(body.languages),
    interests: cleanList(body.interests),
    introduction: typeof body.introduction === "string" ? body.introduction.slice(0, 500) : "",
    communication_style: typeof body.communication_style === "string" ? body.communication_style.slice(0, 160) : null,
    friendship_goals: cleanList(body.friendship_goals, 10),
    profile_visibility: body.profile_visibility === "discoverable" ? "discoverable" : "private"
  };

  const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.from("profiles").upsert(profile);
  if (error) return NextResponse.json({ error: "Profile import failed." }, { status: 400 });
  return NextResponse.json({ success: true, imported_fields: Object.keys(profile).filter(k => k !== "id") });
}
