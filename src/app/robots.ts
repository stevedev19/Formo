import type { MetadataRoute } from "next";

// Private while testing. docs/deploy.md says what to change before going public.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
