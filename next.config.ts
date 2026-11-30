import type { NextConfig } from "next";

// Every page is per-user and reads the session cookie, so pages render on request (no Cache Components).
const nextConfig: NextConfig = {};

export default nextConfig;
