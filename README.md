# Bulletproof Ankle landing page

Two static pages with the same design: `index.html` (Arabic, right to left, served at `/`) and `en.html` (English, left to right, served at `/en`). Both use `site.css` and `app.js`. Every change to one page must be made in the other; `npm test` compares their structure.

Design rules from the owner:

- Four colours only: #0E1012 (dark sections), #F5F2EC (light sections), #E8663D (every call-to-action button, the word INJURY, highlights; never another shade) and #111315 (text on light). Payment logos keep their brand colours.
- Headings use bold geometric Arabic display type to match the sharp BULLETPROOF ANKLE wordmark: Alexandria (800–900) in Arabic, Bebas Neue in English. Body text is IBM Plex Sans Arabic. All are self-hosted in `fonts/`.
- To add an athlete, copy one `<article class="ath">` in `#results`, in both pages.

How it behaves: the plan chosen on a card or in the payment switch is kept for the browser tab and goes into the WhatsApp receipt message. `/?plan=vip` opens with VIP chosen. The language link keeps campaign parameters. The app screens and the four phases move by themselves, except for visitors who ask for reduced motion. FAQs, payment links and WhatsApp links work without JavaScript. `api/events.js` keeps privacy-limited interaction logs (plan, payment and receipt clicks).

`hero-ankle-aligned.jpg` is the social preview image. Sharing services can retain cached cards until they refresh.

No review form, invented testimonials or enrolment counter is displayed. The owner will supply approved quotes later.

Use Node 22+: npm ci, npx playwright install chromium, npm test, npm run preview. Production: https://landing-page-five-pied-29.vercel.app/ . Vercel serves the static root with no build command. When changing domains, update canonical, Open Graph, Twitter, hreflang links in both pages, robots.txt and sitemap.xml together. The payment provider links do not verify payment or create plan-specific sessions; the selected plan and amount are carried into the receipt message.
