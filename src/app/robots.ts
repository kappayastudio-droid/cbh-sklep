import type { MetadataRoute } from "next"

import { SITE_URL } from "@/lib/site"

/**
 * Boty zbierające dane do trenowania modeli i agresywne crawlery komercyjne.
 *
 * Nie wnoszą ruchu ani sprzedaży, a potrafią pobrać cały katalog ze zdjęciami
 * w kilka minut. W grudniu 2026 ruch botów wyczerpał miesięczny limit
 * transferu na Netlify i sklep został wstrzymany.
 *
 * Uwaga: robots.txt to prośba, nie blokada — stosują się do niej boty
 * uczciwe. Na te, które ignorują, potrzebna jest blokada po stronie hostingu.
 */
const UNWANTED_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "CCBot",
  "Google-Extended",
  "PerplexityBot",
  "Bytespider",
  "Amazonbot",
  "Applebot-Extended",
  "FacebookBot",
  "meta-externalagent",
  "Diffbot",
  "SemrushBot",
  "AhrefsBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Strefy prywatne / transakcyjne — poza indeksem.
        disallow: [
          "/admin",
          "/konto",
          "/koszyk",
          "/zamowienie",
          "/login",
          "/rejestracja",
          "/reset-hasla",
          "/api/",
          "/design-system",
          // Warianty tego samego zdjęcia w różnych rozmiarach — nie ma czego
          // indeksować, a każde pobranie kosztuje transfer.
          "/_next/image",
        ],
      },
      {
        userAgent: UNWANTED_BOTS,
        disallow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
