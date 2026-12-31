import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "22mb" }, proxyClientMaxBodySize: "22mb" }, // photos and PDFs from the admin
  async headers() {
    const all = [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      // Browsers obey this only over HTTPS, so it does nothing on a local computer.
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ];
    const hidden = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [{ source: "/:path*", headers: all }, { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] }, { source: "/:lang/organization/elections/:id/vote", headers: hidden }, { source: "/admin/:path*", headers: hidden }, { source: "/:lang/member/:path*", headers: hidden }, ...["pass", "pay", "booking", "certificate"].map((x) => ({ source: `/:lang/${x}/:path*`, headers: hidden }))];
  },
  async redirects() {
    return [{ source: "/", destination: "/hi", permanent: false }];
  },
};
export default config;
