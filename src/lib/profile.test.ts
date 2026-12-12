import { describe, expect, it } from "vitest";
import { validateProfile, getBrowserLanguage } from "./profile";

describe("validateProfile", () => {
  it("accepts a complete public friendship profile", () => {
    expect(validateProfile({display_name:"Alex",age_group:"18_plus",country_code:"DE",ui_language:"en",languages:["English"],interests:["coding"],introduction:"Hello",communication_style:"Thoughtful",friendship_goals:["friends"],profile_visibility:"discoverable"})).toEqual({ok:true});
  });
  it("rejects a blank display name", () => {
    expect(validateProfile({display_name:" ",age_group:"18_plus"}).ok).toBe(false);
  });
  it("rejects unsupported age groups", () => {
    expect(validateProfile({display_name:"Alex",age_group:"any"}).ok).toBe(false);
  });
  it("rejects an introduction longer than 500 characters", () => {
    expect(validateProfile({display_name:"Alex",age_group:"under_18",introduction:"x".repeat(501)}).ok).toBe(false);
  });
  it("uses a supported browser language and falls back to English", () => {
    expect(getBrowserLanguage("de-DE")).toBe("de");
    expect(getBrowserLanguage("xx-YY")).toBe("en");
  });
});