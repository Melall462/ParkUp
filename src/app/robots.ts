import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/host/", "/trips", "/account", "/login", "/auth/", "/api/", "/flyer"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
