import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Appen er en innloggingsbeskyttet klient-app som henter alt fra Supabase i nettleseren,
  // så Cache Components (server-forhåndsrendring av data) er ikke i bruk.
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
