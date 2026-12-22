import type { ScoutRecommendation } from "@/lib/types";

export async function runScout(): Promise<ScoutRecommendation[]> {
  return [
    {
      platform: "Google Search",
      campaign: "Commercial Floor Systems | San Antonio",
      keyword: "warehouse epoxy flooring san antonio",
      angle: "Lead with forklift-ready durability and a planned facility walkthrough.",
      geo: "San Antonio, Schertz, New Braunfels",
    },
    {
      platform: "Meta",
      campaign: "Garage & Residential | San Antonio",
      keyword: "polyaspartic garage floor coating",
      angle: "Show a local before-and-after and emphasize a fast return to garage use.",
      geo: "Greater San Antonio",
    },
    {
      platform: "Local Services",
      campaign: "Coastal Texas Commercial | Corpus Christi",
      keyword: "commercial concrete floor coating",
      angle: "Address moisture and heavy traffic in service bays and coastal facilities.",
      geo: "Corpus Christi and coastal Texas",
    },
  ];
}