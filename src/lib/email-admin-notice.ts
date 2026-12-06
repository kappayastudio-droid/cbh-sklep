import "server-only"

import { Resend } from "resend"

import { SITE_URL } from "@/lib/site"

/**
 * Powiadomienie dla właścicieli sklepu o nowej rejestracji B2B.
 *
 * Osobny moduł, a nie kolejna funkcja w email.ts, bo to jedyna wysyłka
 * kierowana do nas, a nie do klienta — inni odbiorcy, inne zasady.
 *
 * Bezpieczne bez konfiguracji: bez RESEND_API_KEY funkcja jest no-op.
 * Rejestracja klienta NIGDY nie może paść przez awarię poczty.
 */

const FROM = process.env.RESEND_FROM || "CBH Polska <onboarding@resend.dev>"

export type NewRegistrationInput = {
  email: string
  companyName?: string | null
  nip?: string | null
  phone?: string | null
  personName?: string | null
  /** "approved" = NIP potwierdzony automatycznie, "review" = czeka na decyzję. */
  outcome: "approved" | "review"
  /** Zdanie po polsku: dlaczego zatwierdzono albo dlaczego czeka. */
  note?: string | null
}

/**
 * Adresy, na które idą powiadomienia administracyjne.
 * ADMIN_NOTIFY_EMAILS (po przecinku) → ADMIN_EMAILS → adres właściciela.
 */
function adminRecipients(): string[] {
  const raw =
    process.env.ADMIN_NOTIFY_EMAILS ||
    process.env.ADMIN_EMAILS ||
    "leon.polus@chenice.pl"
  return raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
}

function row(label: string, value: string) {
  return (
    '<tr><td style="padding:6px 12px 6px 0;color:#8a857c;font-size:13px;">' +
    label +
    '</td><td style="padding:6px 0;color:#2b2825;font-size:14px;font-weight:500;">' +
    value +
    "</td></tr>"
  )
}

function renderHtml(i: NewRegistrationInput): string {
  const czeka = i.outcome === "review"
  const naglowek = czeka
    ? "Nowe konto czeka na zatwierdzenie"
    : "Nowe konto — zatwierdzone automatycznie"
  const kolor = czeka ? "#b4732a" : "#4a7c59"
  const tlo = czeka ? "#fdf4e7" : "#eef5f0"
  const etykieta = czeka ? "Wymaga decyzji" : "Bez działań"
  const link = SITE_URL + "/admin/klienci"

  return (
    '<!doctype html><html lang="pl"><body style="margin:0;padding:24px;background:#f6f4f0;' +
    'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif;">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px;">' +
    '<div style="display:inline-block;padding:4px 10px;border-radius:999px;background:' +
    tlo +
    ";color:" +
    kolor +
    ';font-size:12px;font-weight:600;">' +
    etykieta +
    "</div>" +
    '<h1 style="margin:14px 0 4px;font-size:19px;color:#2b2825;">' +
    naglowek +
    "</h1>" +
    (i.note
      ? '<p style="margin:0 0 18px;color:#6b665e;font-size:14px;line-height:1.5;">' +
        i.note +
        "</p>"
      : "") +
    '<table style="width:100%;border-collapse:collapse;border-top:1px solid #eceae5;">' +
    row("Firma", i.companyName || "—") +
    row("NIP", i.nip || "—") +
    row("E-mail", i.email) +
    (i.personName ? row("Osoba", i.personName) : "") +
    (i.phone ? row("Telefon", i.phone) : "") +
    "</table>" +
    '<a href="' +
    link +
    '" style="display:inline-block;margin-top:20px;padding:11px 20px;' +
    'background:#787169;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;">' +
    (czeka ? "Sprawdź i zatwierdź" : "Zobacz w panelu") +
    "</a>" +
    '<p style="margin:22px 0 0;color:#a8a49b;font-size:11px;">' +
    "Wiadomość automatyczna ze sklepu CBH Polska.</p></div></body></html>"
  )
}

/**
 * Powiadamia administratorów o nowej rejestracji B2B.
 * Zwraca true przy sukcesie, false gdy pominięto lub błąd. Nigdy nie rzuca.
 */
export async function sendNewRegistrationNotice(
  input: NewRegistrationInput
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.warn(
      "[email] RESEND_API_KEY nie ustawiony — pomijam powiadomienie o rejestracji."
    )
    return false
  }
  const to = adminRecipients()
  if (to.length === 0) return false

  try {
    const resend = new Resend(key)
    const nazwa = input.companyName || input.email
    const { error } = await resend.emails.send({
      from: FROM,
      to,
      subject:
        input.outcome === "review"
          ? "Nowe konto czeka na zatwierdzenie — " + nazwa
          : "Nowe konto B2B — " + nazwa,
      html: renderHtml(input),
    })
    if (error) {
      console.error("[email] Resend error (nowa rejestracja):", error)
      return false
    }
    return true
  } catch (e) {
    console.error("[email] wyjątek przy wysyłce (nowa rejestracja):", e)
    return false
  }
}
