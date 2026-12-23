# flo-website
flo Intelligence in Motion: official website. Static HTML/CSS/JS on Netlify, no build step: a three.js paper-plane hero, a client work page, four service pages, Cal.com booking, a Beehiiv newsletter signup, and flo, a pixel-sprite character with prewritten answers (no backend, no AI).

## Layout
- `index.html`: homepage. Hero, client work, services, how it works, about, FAQ, contact.
- `work.html`: every client, served at `/work`.
- `services/`: four service pages. Each has an answer-first block plus Service, FAQPage and BreadcrumbList schema.
- `shared.css` (shell), `home.css` (homepage), `site.js` (menu, nav tone, reveal, booking modal, video, signup).
- `companion.css` + `companion.js`: the flo character. `ASK` maps a section's `data-flo` key to a question, `SAY` holds the answers, `WORDS` routes typed questions.
- `assets/hero-paper.js` + `assets/vendor/three.*`: the hero. See `FLO-HERO-BUILD-NOTES.md`.
- `sitemap.xml`, `robots.txt`, `llms.txt`: update when a page is added.

## Retired, still in the repo
`pricing.html` and `dashboards/` are redirected in `netlify.toml`; remove a redirect to bring one back. `flow/` is unlinked but still reachable. `assets/hero-flowfield.js` is the previous hero and nothing loads it.

## Environment variables (Netlify → Site settings → Environment)
- `BEEHIIV_API_KEY`: Beehiiv API key for the newsletter signup (`netlify/functions/subscribe.js`).
