import type { NextConfig } from "next";

const pages = process.env.PAGES_BUILD === "1";
const standaloneSite = process.env.STATIC_SITE === "1";
const basePath = pages ? "/buyer-dashboard" : "";

export default {
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  ...((pages || standaloneSite) && { output: "export", basePath }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
} satisfies NextConfig;
