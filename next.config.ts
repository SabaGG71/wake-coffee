import type { NextConfig } from "next";

// Next measures paths from the folder it was started in. When that folder is a
// link to another drive, it mixes the two, so always work from the real folder.
process.chdir(import.meta.dirname);

const nextConfig: NextConfig = {
  // Lets the dev server be opened on 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  experimental: {
    // Photo uploads from the editor. The browser shrinks them first (max
    // 2400px), and Vercel takes at most 4.5 MB per request anyway.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    // Photos come in ready-made widths (scripts/images/variants.mjs), not
    // through Vercel's optimizer: the Hobby quota ran out (402s, 2026-11-20).
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    qualities: [75, 80],
  },
  // The picture for shared links is cut from a photo in public/, which Vercel
  // serves itself and leaves out of the server's files (src/app/media/[file]).
  outputFileTracingIncludes: {
    "/media/\\[file\\]": ["./public/photos/*.w1200.webp"],
  },
  partialPrefetching: true,
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
