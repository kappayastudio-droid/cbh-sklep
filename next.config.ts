import type { NextConfig } from "next";

import { legacyRedirects } from "./src/lib/legacy-redirects";

const nextConfig: NextConfig = {
  images: {
    // AVIF/WebP zamiast PNG/JPEG — zwykle 30-50% mniej bajtów przy tej samej
    // jakości. Kolejność ma znaczenie: przeglądarka dostaje pierwszy format,
    // który obsługuje.
    formats: ["image/avif", "image/webp"],

    // Bez tego Next generuje warianty aż do 3840 px. Na ekranie 1920 px
    // z DPR 2 i `sizes="100vw"` oznaczało to wariant 3840 px z kilkumegowego
    // źródła — przy 100 tys. żądań to właśnie zjadło limit transferu.
    // 1920 px wystarcza dla każdego realnego układu w tym sklepie.
    deviceSizes: [640, 750, 828, 1080, 1200, 1600, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],

    // Rok w cache CDN. Zdjęcie produktu nie zmienia się pod tym samym adresem;
    // przy podmianie zmienia się nazwa pliku.
    minimumCacheTTL: 31536000,
  },
  // Przekierowania 301 ze starego sklepu WordPress — chronią pozycje w Google.
  async redirects() {
    return legacyRedirects();
  },
};

export default nextConfig;
