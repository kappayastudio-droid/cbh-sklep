import "server-only"

/**
 * Ochrona formularza rejestracji przed botami — bez CAPTCHY.
 *
 * Powód: w październiku i listopadzie 2026 do bazy weszły konta z losowymi
 * nazwami firm ("drgglx", "sfwikq") na jednorazowych skrzynkach. Weryfikacja
 * NIP ich nie zatrzymała, bo sprawdza numer, nie człowieka.
 *
 * Trzy sita, każde tanie i niewidoczne dla prawdziwego klienta:
 *  1. pułapka — pole ukryte przed człowiekiem, które bot wypełnia,
 *  2. czas — formularz wypełniony w ułamku sekundy to nie człowiek,
 *  3. domena — skrzynki jednorazowe.
 *
 * Świadomie NIE blokujemy po IP ani nie liczymy prób: salon może rejestrować
 * się zza tego samego łącza co inny salon w tym samym budynku.
 */

/** Nazwa pola-pułapki. Neutralna, żeby bot uznał ją za prawdziwą. */
export const HONEYPOT_FIELD = "company_website"

/** Nazwa ukrytego pola ze znacznikiem czasu wyświetlenia formularza. */
export const TIMESTAMP_FIELD = "form_rendered_at"

/** Poniżej tylu milisekund od wyświetlenia formularza odrzucamy zgłoszenie. */
const MIN_FILL_MS = 3000

/** Górna granica — stary, odleżany formularz też jest podejrzany (24 h). */
const MAX_FILL_MS = 24 * 60 * 60 * 1000

/**
 * Domeny skrzynek jednorazowych. Lista celowo krótka — same domeny, które
 * faktycznie pojawiły się w tej bazie, plus najpopularniejsze serwisy.
 * Rozszerzać, gdy przejdzie kolejny bot.
 */
const DISPOSABLE_DOMAINS = new Set([
  "euploading.com",
  "maxxspace.com",
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "throwawaymail.com",
  "sharklasers.com",
  "getnada.com",
  "dispostable.com",
  "trashmail.com",
  "fakeinbox.com",
  "mohmal.com",
])

export type BotCheck =
  | { ok: true }
  | { ok: false; reason: "honeypot" | "too_fast" | "stale" | "disposable" }

/**
 * Sprawdza zgłoszenie rejestracji. Zwraca powód odrzucenia do logów —
 * klientowi nigdy nie pokazujemy, które sito zadziałało.
 */
export function checkRegistration(formData: FormData, email: string): BotCheck {
  // 1. Pułapka — człowiek nie widzi tego pola, więc go nie wypełni.
  const trap = String(formData.get(HONEYPOT_FIELD) ?? "").trim()
  if (trap) return { ok: false, reason: "honeypot" }

  // 2. Czas wypełniania.
  const rendered = Number(formData.get(TIMESTAMP_FIELD) ?? 0)
  if (Number.isFinite(rendered) && rendered > 0) {
    const elapsed = Date.now() - rendered
    if (elapsed < MIN_FILL_MS) return { ok: false, reason: "too_fast" }
    if (elapsed > MAX_FILL_MS) return { ok: false, reason: "stale" }
  }

  // 3. Skrzynka jednorazowa.
  const domain = email.split("@")[1]?.toLowerCase().trim()
  if (domain && DISPOSABLE_DOMAINS.has(domain)) {
    return { ok: false, reason: "disposable" }
  }

  return { ok: true }
}
