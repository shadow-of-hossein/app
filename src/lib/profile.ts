export type AgeGroup = "under_18" | "18_plus";
export type ProfileInput = {
  display_name?: string; age_group?: string | null; age_years?: number | null;
  preferred_age_min?: number | null; preferred_age_max?: number | null;
  country_code?: string; ui_language?: string; languages?: string[]; interests?: string[];
  introduction?: string; communication_style?: string; friendship_goals?: string[]; profile_visibility?: string;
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
export function validateAgePreferences(age: number | null | undefined, min: number | null | undefined, max: number | null | undefined): {ok:true} | {ok:false;error:string} {
  if (age == null) return min == null && max == null ? {ok:true} : {ok:false,error:"Age preferences are available after age information is imported."};
  if (!Number.isInteger(age) || age < 13 || age > 120) return {ok:false,error:"Age information must be a whole number from 13 to 120."};
  if (!Number.isInteger(min) || !Number.isInteger(max) || min == null || max == null) return {ok:false,error:"Choose both a minimum and maximum age."};
  if (min < 13 || max > 120 || min > max) return {ok:false,error:"Enter a valid age range from 13 to 120."};
  if (age < 18 && (min >= 18 || max >= 18)) return {ok:false,error:"Members under 18 can only choose an age range under 18."};
  if (age >= 18 && min < 18) return {ok:false,error:"Adult members can only choose an age range of 18 or older."};
  return {ok:true};
}
export function mutuallyAgeCompatible(aAge:number,aMin:number,aMax:number,bAge:number,bMin:number,bMax:number):boolean {
  return ((aAge<18)===(bAge<18)) && bAge>=aMin && bAge<=aMax && aAge>=bMin && aAge<=bMax;
}