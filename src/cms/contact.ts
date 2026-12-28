// The contact details as the site shows them, with the phone link worked out
// from the number as typed.
export type ContactSettings = { phone: string; email: string; instagram: string; base: string; region: string; reach: string }

export function toContact(c: ContactSettings) {
  const digits = c.phone.replace(/\D/g, "")
  const e164 = digits.length === 10 ? `+1${digits}` : digits ? `+${digits}` : ""
  return {
    ...c,
    phoneHref: e164 ? `tel:${e164}` : "",
    phoneSchema: e164.length === 12 ? `+1-${e164.slice(2, 5)}-${e164.slice(5, 8)}-${e164.slice(8)}` : e164,
    instagramUrl: c.instagram ? `https://www.instagram.com/${c.instagram.replace(/^@/, "")}` : "",
  }
}

export type Contact = ReturnType<typeof toContact>
