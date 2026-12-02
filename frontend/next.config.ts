
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep advanced cache rendering disabled
  // while building the authentication system.

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
