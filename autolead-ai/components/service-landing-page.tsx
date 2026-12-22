import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, MapPin } from "lucide-react";
import { ConsentManager } from "@/components/consent-manager";
import { EstimateForm } from "@/components/estimate-form";
import { PhoneLink, SmsLink } from "@/components/phone-link";
import { getState } from "@/lib/store";
import { getBusinessPhone } from "@/lib/phone";
import { ThemeToggle } from "@/components/theme-provider";

export interface ServiceOffer {
  slug: string;
  name: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  imageCredit: string;
  projectType: string;
  bestFor: string[];
  benefits: { title: string; copy: string }[];
  areas: string[];
  estimatePrompt: string;
}

export async function ServiceLandingPage({ offer }: { offer: ServiceOffer }) {
  const state = await getState();
  const businessName = state.settings.businessName;
  const serviceArea = state.settings.serviceArea;
  const contact = getBusinessPhone();
  const phone = contact?.phone ?? null;
  const phoneLabel = contact?.label ?? "";
  const configuredReviewUrl = process.env.BUSINESS_GOOGLE_REVIEW_URL;
  let reviewUrl: string | null = null;
  try {
    if (configuredReviewUrl && new URL(configuredReviewUrl).protocol === "https:") reviewUrl = configuredReviewUrl;
  } catch {
    reviewUrl = null;
  }

  return <div className="marketing-site">
    <header className="marketing-header">
      <Link className="marketing-brand" href="/services/commercial-floor-coatings" aria-label={`${businessName} home`}>
        <Image className="marketing-brand-logo" src="/images/ryntek-logo.jpg" alt="" width={42} height={42} priority /><span><strong>{businessName}</strong><small>The Golden Standard</small></span>
      </Link>
      <nav className="marketing-nav" aria-label="Services">
        <Link className={offer.slug === "commercial-floor-coatings" ? "selected" : ""} href="/services/commercial-floor-coatings">Commercial</Link>
        <Link className={offer.slug === "garage-floor-coatings" ? "selected" : ""} href="/services/garage-floor-coatings">Residential</Link>
        <a href="#service-area">Service area</a>
      </nav>
      <div className="marketing-contact-actions">
        {phone ? <><PhoneLink className="marketing-phone" phone={phone} label="Call" placement="header" /><SmsLink className="marketing-sms" phone={phone} /></> : <a className="marketing-header-cta" href="#estimate-form">Request an estimate <ArrowUpRight size={14} /></a>}
        <ThemeToggle className="marketing-theme-toggle" />
      </div>
    </header>

    <main>
      <section className="service-hero">
        <Image className="service-hero-image" src={offer.image} alt={offer.imageAlt} fill priority sizes="100vw" />
        <div className="service-hero-shade" />
        <div className="service-hero-inner">
          <div className="service-kicker"><span />{offer.name} <span className="kicker-divider">/</span> San Antonio & coastal Texas</div>
          <h1>{offer.title}</h1>
          <p>{offer.summary}</p>
          <div className="service-hero-actions"><a className="marketing-primary" href="#estimate-form">{offer.estimatePrompt}<ArrowRight size={16} /></a>{phone && <PhoneLink className="marketing-secondary" phone={phone} label={`Call ${phoneLabel}`} placement="hero" />}{phone && <SmsLink className="marketing-secondary" phone={phone} label={`Text ${phoneLabel}`} />}</div>
          <a className="service-scroll" href="#approach"><ArrowDown size={14} /> Explore the system</a>
        </div>
        <div className="service-photo-credit">Representative reference image · {offer.imageCredit}. Not RynTek project photography.</div>
      </section>

      <section className="service-location-strip" id="service-area">
        <div className="location-heading"><MapPin size={17} /><span>Serving South Texas</span></div>
        <div className="location-list">{offer.areas.map((area) => <span key={area}>{area}</span>)}</div>
        <span className="location-detail">{serviceArea}</span>
      </section>
      {reviewUrl && <div className="business-review-link"><span>See feedback on our Google Business Profile</span><a href={reviewUrl} target="_blank" rel="noreferrer">View Google profile <ArrowUpRight size={14} /></a></div>}

      <section className="service-section service-approach" id="approach">
        <div className="service-section-intro"><div className="marketing-eyebrow">Built around the space</div><h2>Start with the concrete.<br />Choose the right system.</h2></div>
        <div className="service-approach-copy"><p>Every project starts with a conversation about the slab, how the space is used, and what matters most: cleanability, appearance, traffic, or downtime.</p><p>{businessName} can review the project details and recommend a next step before you commit to a system.</p><a className="text-link" href="#estimate-form">Tell us about your floor <ArrowRight size={15} /></a></div>
      </section>

      <section className="service-use-section">
        <div className="service-use-heading"><div className="marketing-eyebrow">Where this system fits</div><h2>{offer.name}, considered for your day-to-day use.</h2></div>
        <div className="service-use-grid">{offer.benefits.map((benefit, index) => <article className="service-use-item" key={benefit.title}><span className="service-item-number">0{index + 1}</span><h3>{benefit.title}</h3><p>{benefit.copy}</p></article>)}</div>
        <p className="service-best-for"><Check size={15} /> Common project types: {offer.bestFor.join(" · ")}</p>
      </section>

      <section className="service-estimate-section">
        <div className="estimate-side-copy"><div className="marketing-eyebrow">A useful first conversation</div><h2>{offer.estimatePrompt}, without the guesswork.</h2><p>Share the approximate area and location. The team will follow up to learn about your surface and project timing.</p>
          <div className="estimate-next-step"><span>01</span><p><strong>Tell us the basics</strong><br />Project type, size, and location.</p></div><div className="estimate-next-step"><span>02</span><p><strong>Review the project</strong><br />A specialist follows up using your preferred contact details.</p></div>
          {phone && <div className="estimate-contact-actions"><PhoneLink className="estimate-call-link" phone={phone} label={`Call ${phoneLabel}`} placement="estimate-section" /><SmsLink className="estimate-call-link" phone={phone} label={`Text ${phoneLabel}`} /></div>}
        </div>
        <EstimateForm projectType={offer.projectType} serviceArea={serviceArea} />
      </section>

      <section className="service-bottom-band"><span>Planning a floor project in South Texas?</span><a href="#estimate-form">Start with an estimate request <ArrowRight size={15} /></a></section>
    </main>
    <footer className="marketing-footer"><span>© {new Date().getFullYear()} {businessName}</span><span>San Antonio · Corpus Christi · Coastal Texas</span><a href="https://www.instagram.com/ryntekepoxy/" target="_blank" rel="noreferrer">Instagram @ryntekepoxy <ArrowUpRight size={12} /></a><Link href="/privacy">Privacy</Link></footer>
    {phone && <nav className="marketing-mobile-actions" aria-label="Quick contact">
      <PhoneLink className="marketing-mobile-call" phone={phone} label="Call now" placement="mobile-bar" />
      <SmsLink className="marketing-mobile-text" phone={phone} label="Text us" />
      <a className="marketing-mobile-estimate" href="#estimate-form">Get estimate</a>
    </nav>}
    <ConsentManager />
  </div>;
}