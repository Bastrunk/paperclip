import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3105")).replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/", "/services/", "/privacy"], disallow: ["/command", "/campaigns", "/leads", "/settings", "/api/"] }],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}