import type { NextConfig } from "next";

export default {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
} satisfies NextConfig;
