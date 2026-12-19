import { describe, expect, it } from "vitest";
import { validateProfile, getBrowserLanguage, validateAgePreferences, mutuallyAgeCompatible } from "./profile";
describe("validateProfile", () => {
  it("accepts a complete public friendship profile", () => { expect(validateProfile({display_name:"Alex",age_group:"18_plus",age_years:19,preferred_age_min:18,preferred_age_max:25,country_code:"DE",ui_language:"en",languages:["English"],interests:["coding"],introduction:"Hello",communication_style:"Thoughtful",friendship_goals:["friends"],profile_visibility:"discoverable"})).toEqual({ok:true}); });
  it("rejects a blank display name", () => { expect(validateProfile({display_name:" ",age_group:"18_plus"}).ok).toBe(false); });
  it("rejects unsupported age groups", () => { expect(validateProfile({display_name:"Alex",age_group:"any"}).ok).toBe(false); });
  it("rejects an introduction longer than 500 characters", () => { expect(validateProfile({display_name:"Alex",age_group:"under_18",introduction:"x".repeat(501)}).ok).toBe(false); });
  it("uses a supported browser language and falls back to English", () => { expect(getBrowserLanguage("de-DE")).toBe("de"); expect(getBrowserLanguage("xx-YY")).toBe("en"); });
});
describe("validateAgePreferences",()=>{
  it("allows an adult to select an exact younger adult age",()=>{expect(validateAgePreferences(19,18,18)).toEqual({ok:true});});
  it("keeps a minor's range below 18",()=>{expect(validateAgePreferences(16,15,17)).toEqual({ok:true});});
  it("rejects a minor range that crosses into adulthood",()=>{expect(validateAgePreferences(16,16,19).ok).toBe(false);});
  it("rejects an adult range that includes minors",()=>{expect(validateAgePreferences(19,17,21).ok).toBe(false);});
  it("rejects reversed age ranges",()=>{expect(validateAgePreferences(19,25,18).ok).toBe(false);});
  it("requires age preferences only after age import",()=>{expect(validateAgePreferences(null,null,null)).toEqual({ok:true});});
});
describe("mutuallyAgeCompatible",()=>{
  it("matches an adult only when both users' age preferences include each other",()=>{expect(mutuallyAgeCompatible(19,18,22,18,18,20)).toBe(true);});
  it("rejects a match when only one user's age preference includes the other",()=>{expect(mutuallyAgeCompatible(19,18,22,25,18,25)).toBe(false);});
  it("never matches a minor with an adult",()=>{expect(mutuallyAgeCompatible(17,15,17,18,18,21)).toBe(false);});
});