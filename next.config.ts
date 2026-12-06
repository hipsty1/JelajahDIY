import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/facilities": ["./public/data/facilities.csv"],
  },
};

export default nextConfig;
