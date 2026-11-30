import type { NextConfig } from "next";

// Every page is per-user and reads the session cookie, so pages render on request (no Cache Components).
// PGlite is only loaded by `next dev` without DATABASE_URL (see lib/db.ts).
const nextConfig: NextConfig = { serverExternalPackages: ["@electric-sql/pglite"] };

export default nextConfig;
