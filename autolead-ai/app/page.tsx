import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { PhoneLink, SmsLink } from "@/components/phone-link";
import { getState } from "@/lib/store";
import { getBusinessPhone } from "@/lib/phone";
import { ThemeToggle } from "@/components/theme-provider";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Floor Coatings for South Texas | RynTek Epoxy",
  description: "Explore commercial concrete floor systems and residential garage coatings in San Antonio and coastal Texas.",
  openGraph: {
    images: [{
      url: "/images/ryntek-brand-banner.png",
      width: 1200,
      height: 512,
      alt: "RynTek Epoxy's gold logo over a black flake epoxy floor.",
    }],
  },
};

export default async function HomePage() {
  const { settings } = await getState();
  const contact = getBusinessPhone();
  const phone = contact?.phone ?? null;
  const phoneLabel = contact?.label ?? "";
  const reviewUrl = process.env.BUSINESS_GOOGLE_REVIEW_URL;
  const services = [
    {
      title: "Commercial floor coatings",
      copy: "Plan a concrete floor system around warehouse traffic, service bays, or facility operations.",
      image: "/images/commercial-floor-reference.webp",
      alt: "Illustrative commercial concrete floor coating installation.",
      credit: "Craftsman Concrete Floors via Unsplash",
      href: "/services/commercial-floor-coatings",
      action: "Explore commercial",
    },
    {
      title: "Garage floor coatings",
      copy: "Compare finish options for home garages, workshops, and covered patios.",
      image: "/images/residential-concrete-reference.webp",
      alt: "Illustrative clean concrete interior floor.",
      credit: "Liana S via Unsplash",
      href: "/services/garage-floor-coatings",
      action: "Explore residential",
    },
  ];

  return <div className="marketing-site">
    <header className="marketing-header">
      <Link className="marketing-brand" href="/" aria-label={`${settings.businessName} home`}>
        <Image className="marketing-brand-logo" src="/images/ryntek-logo.jpg" alt="" width={42} height={42} priority />
        <span><strong>{settings.businessName}</strong><small>The Golden Standard</small></span>
      </Link>
      <nav className="marketing-nav" aria-label="Services">
        <Link href="/services/commercial-floor-coatings">Commercial</Link>
        <Link href="/services/garage-floor-coatings">Residential</Link>
        <a href="#service-area">Service area</a>
      </nav>
      <div className="marketing-contact-actions">
        {phone ? <><PhoneLink className="marketing-phone" phone={phone} label="Call" placement="homepage-header" /><SmsLink className="marketing-sms" phone={phone} label="Text" /></> : <a className="marketing-header-cta" href="#services">Explore services <ArrowUpRight size={14} /></a>}
        <ThemeToggle className="marketing-theme-toggle" />
      </div>
    </header>

    <main>
      <section className="service-hero home-hero">
        <Image className="service-hero-image" src="/images/commercial-floor-reference.webp" alt="" fill priority sizes="100vw" />
        <div className="service-hero-shade" />
        <div className="service-hero-inner">
          <div className="service-kicker"><span />The Golden Standard · {settings.businessName}</div>
          <h1>Custom color. Professional finish.</h1>
          <p>With hundreds of flake color combinations, {settings.businessName} can create a finish that fits your style and gives your garage, patio, or porch a durable surface built to last.</p>
          <div className="service-hero-actions">
            <Link className="marketing-primary" href="/services/garage-floor-coatings">Explore floor options <ArrowRight size={16} /></Link>
            <Link className="marketing-secondary" href="/services/commercial-floor-coatings">Commercial projects <ArrowRight size={16} /></Link>
            {phone && <PhoneLink className="marketing-secondary" phone={phone} label={`Call ${phoneLabel}`} placement="homepage-hero" />}
            {phone && <SmsLink className="marketing-secondary" phone={phone} label={`Text ${phoneLabel}`} />}
          </div>
          <a className="service-scroll" href="#services"><ArrowRight size={14} /> Find the right service</a>
        </div>
        <div className="service-photo-credit">Representative reference image · Craftsman Concrete Floors via Unsplash. Not {settings.businessName} project photography.</div>
      </section>

      <section className="service-location-strip" id="service-area">
        <div className="location-heading"><MapPin size={17} /><span>Serving South Texas</span></div>
        <div className="location-list"><span>San Antonio</span><span>Schertz & New Braunfels</span><span>Corpus Christi & coastal Texas</span></div>
        <span className="location-detail">{settings.serviceArea}</span>
      </section>

      <section className="home-services" id="services">
        <div className="home-services-heading">
          <div><div className="marketing-eyebrow">Start with your space</div><h2>Two ways to plan a better concrete floor.</h2></div>
          <p>Share the project size, location, and how the space is used. The service pages explain what to consider and let you request an estimate.</p>
        </div>
        <div className="home-service-grid">{services.map((service) => <article className="home-service-card" key={service.href}>
          <Link href={service.href} className="home-service-image">
            <Image src={service.image} alt={service.alt} fill sizes="(max-width: 700px) 100vw, 50vw" />
            <span className="home-image-credit">Reference image · {service.credit}</span>
          </Link>
          <div className="home-service-copy"><div className="marketing-eyebrow">{service.title.startsWith("Commercial") ? "Business & facilities" : "Homes & garages"}</div><h3>{service.title}</h3><p>{service.copy}</p><Link className="text-link" href={service.href}>{service.action}<ArrowRight size={15} /></Link></div>
        </article>)}</div>
      </section>

      <section className="home-next-step">
        <div><div className="marketing-eyebrow">A useful first conversation</div><h2>Every project starts with the details.</h2><p>Talk through the concrete, the way you use the space, and the service area before choosing a coating system.</p></div>
        <div className="home-next-actions"><Link className="marketing-primary" href="/services/commercial-floor-coatings#estimate-form">Request a project estimate <ArrowRight size={16} /></Link>{reviewUrl?.startsWith("https://") && <a className="text-link" href={reviewUrl} target="_blank" rel="noreferrer">View our Google Business Profile <ArrowUpRight size={14} /></a>}</div>
      </section>
    </main>
    <footer className="marketing-footer"><span>© {new Date().getFullYear()} {settings.businessName}</span><span>San Antonio · Corpus Christi · Coastal Texas</span><a href="https://www.instagram.com/ryntekepoxy/" target="_blank" rel="noreferrer">Instagram @ryntekepoxy <ArrowUpRight size={12} /></a><Link href="/privacy">Privacy</Link><Link href="/command">Business dashboard</Link></footer>
    {phone && <nav className="marketing-mobile-actions" aria-label="Quick contact">
      <PhoneLink className="marketing-mobile-call" phone={phone} label="Call now" placement="mobile-bar" />
      <SmsLink className="marketing-mobile-text" phone={phone} label="Text us" />
      <Link className="marketing-mobile-estimate" href="/services/garage-floor-coatings#estimate-form">Get estimate</Link>
    </nav>}
  </div>;
}
