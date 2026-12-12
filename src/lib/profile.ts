export type AgeGroup = "under_18" | "18_plus";
export type ProfileInput = {
  display_name?: string; age_group?: string | null; country_code?: string; ui_language?: string;
  languages?: string[]; interests?: string[]; introduction?: string;
  communication_style?: string; friendship_goals?: string[]; profile_visibility?: string;
};
const supportedLanguages = ["en","fa","de","fr","es","it","pt","ru","tr","ar","ja","ko","zh"];
export function getBrowserLanguage(language?: string | null): string {
  const candidate = (language || "en").toLowerCase().split("-")[0];
  return supportedLanguages.includes(candidate) ? candidate : "en";
}
export function validateProfile(profile: ProfileInput): {ok:true} | {ok:false; error:string} {
  const name = (profile.display_name || "").trim();
  if (!name || name.length > 40) return {ok:false,error:"Display name must be between 1 and 40 characters."};
  if (profile.age_group != null && profile.age_group !== "under_18" && profile.age_group !== "18_plus") return {ok:false,error:"Invalid imported age group."};
  if ((profile.introduction || "").length > 500) return {ok:false,error:"Introduction must be 500 characters or fewer."};
  if (profile.profile_visibility && !["private","discoverable"].includes(profile.profile_visibility)) return {ok:false,error:"Invalid profile visibility."};
  return {ok:true};
}