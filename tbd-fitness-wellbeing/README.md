# TBD Fitness and Wellbeing — website

Static website for TBD Fitness and Wellbeing (part of the Phillosophy2.0 Group): sports injury
massage therapy and personal training in Bradford & West Yorkshire.

Astro (static output) · TypeScript strict · Tailwind CSS v4 · lucide-astro icons · minimal vanilla JS.

## Pages

| Page | URL | Copy source (Phil's business overview document, Bradford & West Yorkshire version) |
| --- | --- | --- |
| Home | `/` | "1. Homepage Copy" |
| About | `/about/` | "2. About Section / About Page Copy" |
| Services | `/services/` | "3. Services Page Copy", including the Accessibility & Service FAQ |
| Contact | `/contact/` | Enquiry form; heading and intro reuse the Home page's closing banner ("Get in Touch") |

## Editing the copy

All wording lives in **`src/config/site.ts`**, word for word from the document. Text sits between
backticks, so apostrophes and quotes can be typed normally. Keep the backticks and the comma after
each value.

The only filled-in placeholder is the "Where are sessions held?" answer, which uses the document's own
"mobile home visits across Bradford & West Yorkshire" option.

## Business details (`settings` in `src/config/site.ts`)

Values in `[square brackets]` are placeholders and are kept **off** the website until they are
replaced (brackets included).

| Field | Effect once filled in |
| --- | --- |
| `email`, `phone`, `whatsappUrl`, `instagramHandle` + `instagramUrl` | Contact links on the Contact page and in the footer |
| `bookingUrl` | Online booking calendar (e.g. Cal.com) embedded on the Contact page |
| `web3FormsAccessKey` | Switches the enquiry form on (free key from web3forms.com; messages go to the email it is registered to). Until then, submitting shows "not switched on yet" and sends nothing |

Also update `site` in `astro.config.mjs` to the live domain (used for canonical and social-preview URLs).

## Run

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # astro check (types) + static build into dist/
npm run preview  # serve dist/
```

## Deploy

Vercel project `tbd-fitness-wellbeing`: framework Astro, build command `npm run build`, output
directory `dist`, root directory left blank (the repository root is the site root). No environment
variables or server adapter are needed. Any static host works the same way (e.g. Cloudflare Pages).

## Accessibility notes

- All interactive elements are at least 48×48px; visible focus ring everywhere; skip link; the current
  page is marked in the menu; native `<details>` FAQ that works without JavaScript.
- Motion (smooth scroll, transitions) only runs under `prefers-reduced-motion: no-preference`.
- Form errors and status use text and symbols, not colour alone; errors are announced and focus moves
  to the first problem.
- Colour adjustments so all text meets WCAG AAA (7:1): `--text-secondary` is `#425066`, and terracotta
  text uses `--accent-warm-text` `#853718`; `#C85A32` is used for decorative graphics only.
