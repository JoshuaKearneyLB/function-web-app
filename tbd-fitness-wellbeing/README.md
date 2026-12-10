# TBD Fitness & Wellbeing — website

Static, zero-running-cost landing page for a mobile sports injury massage and inclusive personal
training service across Bradford & West Yorkshire (part of the Phillosophy2.0 Group).

Astro (static output) · TypeScript strict · Tailwind CSS v4 · lucide-astro icons · ~2 KB of vanilla JS.

## Run

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # astro check (types) + static build into dist/
npm run preview  # serve dist/
```

## Fill in the business details

Everything lives in `src/config/site.ts`. Values in `[square brackets]` are placeholders:
replace the whole value (brackets included) and rebuild.

| Field | Effect when filled in |
| --- | --- |
| `businessName` / `businessNameDisplay` | Page title, logo, footer, structured data |
| `contactEmail`, `contactPhone`, `whatsappLink`, `instagramUrl` / `instagramHandle` | Contact links (placeholders are kept out of the JSON-LD schema) |
| `calComBookingUrl` | Replaces the "coming soon" box with the live Cal.com booking page in an iframe, and shows **Open Booking Calendar** |
| `web3FormsAccessKey` | Connects the enquiry form. Until then, submitting shows an honest "not connected yet" message and sends nothing |
| `servicePostcodes`, `serviceHours` | Contact card |

Also update `site` in `astro.config.mjs` to the live domain (canonical and OpenGraph URLs).

Get a free Web3Forms access key at web3forms.com (the key is public by design; submissions go to the email it is registered to).

## Deploy to Cloudflare Pages

Connect the repository in Cloudflare Pages with: build command `npm run build`, output directory `dist`,
root directory `tbd-fitness-wellbeing` (if this folder stays inside a larger repo), Node 22.23+.
No environment variables or server adapter are needed.

## Accessibility notes

- All interactive elements are at least 48×48px; visible focus ring everywhere; skip link; native `<details>` FAQ.
- Motion (smooth scroll, transitions) only runs under `prefers-reduced-motion: no-preference`.
- Form errors and status use text and symbols, not colour alone; errors are announced and focus moves to the first problem.
- Colour adjustments versus the brief, so all text meets WCAG AAA (7:1):
  `--text-secondary` is `#425066` (brief: `#475569`, which is 6.9:1 on the tint band), and terracotta text
  uses `--accent-warm-text` `#853718`. The brief's `#C85A32` (4.0:1) is kept for decorative graphics only.
