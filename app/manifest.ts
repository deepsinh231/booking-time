import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shree Temple Garba 2026 — Ticketing & Gate Access",
    short_name: "Garba Pass",
    description:
      "Multi-day Navratri Garba festival ticketing, counter POS, physical pass binding, and QR gate check-in.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffbeb",
    theme_color: "#7f1d1d",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}

