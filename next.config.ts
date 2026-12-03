import type { NextConfig } from "next";

/** Optional sub-path to serve the app under (e.g. "/time"); empty serves from the root of its domain. */
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Room for a 1 MB logo upload, or a client import of a few thousand rows.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // The report PDF route runs headless Chrome: kept out of the bundle, its binary shipped with the route.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: { "/api/report-pdf": ["./node_modules/@sparticuz/chromium/bin/**", "./assets/pdf/**"] },
  async redirects() {
    return basePath
      ? [{ source: "/", destination: basePath, basePath: false, permanent: false }]
      : [];
  },
};

export default nextConfig;
