import type { Metadata } from "next";
import { ServiceLandingPage, type ServiceOffer } from "@/components/service-landing-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Commercial Epoxy Floor Coatings | San Antonio & Coastal Texas",
  description: "Discuss commercial concrete floor coatings for warehouses, service bays, and facilities in San Antonio and coastal Texas.",
};

const offer: ServiceOffer = {
  slug: "commercial-floor-coatings",
  name: "Commercial floor coatings",
  title: "A floor system planned around your operation.",
  summary: "Commercial epoxy and polyaspartic floor coating conversations for warehouses, service bays, and high-use concrete across South Texas.",
  image: "/images/commercial-floor-reference.webp",
  imageAlt: "Commercial concrete floor coating being applied by a crew inside a warehouse.",
  imageCredit: "Craftsman Concrete Floors via Unsplash",
  projectType: "Commercial warehouse or facility",
  bestFor: ["Warehouses", "Fleet and service bays", "Commercial facilities"],
  benefits: [
    { title: "Match the work", copy: "Share traffic, equipment, cleaning routines, and the areas that need to stay operational." },
    { title: "Review the slab", copy: "Existing coatings, repairs, moisture, and surface preparation all affect system recommendations." },
    { title: "Plan the window", copy: "Discuss project phasing and timing around deliveries, shifts, and facility access." },
  ],
  areas: ["San Antonio", "Schertz & New Braunfels", "Corpus Christi & coastal Texas"],
  estimatePrompt: "Plan a site assessment",
};

export default function CommercialFloorCoatingsPage() {
  return <ServiceLandingPage offer={offer} />;
}