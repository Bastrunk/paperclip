import type { Metadata } from "next";
import { ServiceLandingPage, type ServiceOffer } from "@/components/service-landing-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Residential Garage Floor Coatings | San Antonio, TX",
  description: "Explore residential garage floor coating options and request a project estimate in San Antonio and nearby South Texas communities.",
};

const offer: ServiceOffer = {
  slug: "garage-floor-coatings",
  name: "Residential garage coatings",
  title: "Custom color. Professional finish.",
  summary: "With hundreds of flake color combinations to choose from, RynTek Epoxy can create a finish that fits your style while giving your garage, patio, or porch a durable surface built to last.",
  image: "/images/residential-concrete-reference.webp",
  imageAlt: "Soft late-day light across a clean concrete interior floor.",
  imageCredit: "Liana S via Unsplash",
  projectType: "Residential garage floor",
  bestFor: ["Home garages", "Patios", "Porches"],
  benefits: [
    { title: "Choose the finish", copy: "Talk through solid colors, decorative flake, gloss, and the look that suits your home." },
    { title: "Understand the surface", copy: "Cracks, previous coatings, and moisture are useful to discuss before choosing a floor system." },
    { title: "Fit your routine", copy: "Share vehicle use, storage, workshop needs, and the timing you have in mind." },
  ],
  areas: ["San Antonio", "Alamo Heights & Converse", "Boerne & New Braunfels"],
  estimatePrompt: "Request a garage estimate",
};

export default function GarageFloorCoatingsPage() {
  return <ServiceLandingPage offer={offer} />;
}