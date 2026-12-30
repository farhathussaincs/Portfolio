import fs from "node:fs";
import path from "node:path";
import { Html, Head, Main, NextScript } from "next/document";
// Both written by scripts/build-assets.mjs. Hashed file names let browsers cache them for good.
import assets from "../src/generated/assets.json";

// The page CSS goes inside the HTML, as in the original single-file site: the first paint needs
// no second request. (This file only runs at build time, so reading from disk is fine.)
const PAGE_CSS = fs.readFileSync(path.join(process.cwd(), "src/generated/page.css"), "utf8");

// Fonts load without blocking first paint (text shows in the fallback font, then swaps),
// exactly like the old Google Fonts link, but from this site instead of two Google domains.
const LOAD_FONTS = `(function(){var l=document.createElement('link');l.rel='stylesheet';l.href=${JSON.stringify(
  assets.fonts
)};l.media='print';l.onload=function(){this.media='all'};document.head.appendChild(l)})();`;

// Laptops and monitors: scale the whole layout so it looks as it does in the 1536x735 window it was designed in.
// Sets --fit (used in globals.css) before the first paint. Phones and upright tablets have their own layouts.
const FIT = `(function(){var d=document.documentElement;function f(){var w=innerWidth,h=innerHeight,z=1;
if(w>=768&&w>h&&h>500){z=Math.max(.6,Math.min(w/1366,h/735,2.4));if(Math.abs(z-1)<.03)z=1}
d.style.setProperty('--fit',z.toFixed(3))}f();addEventListener('resize',f)})();`;

const SITE = "https://farhathussain.vercel.app/";
// Small square logo on purpose: WhatsApp then shows the compact card (logo left, title and text right).
// A wide image such as img/og-image.jpg gives the big-picture card instead.
const OG_IMAGE = `${SITE}img/share-logo.png`;
const TITLE = "Farhat Hussain | Full Stack Developer";
const DESCRIPTION =
  "Farhat Hussain, Full Stack Developer in Karachi building production ERP, CRM and web apps with Node.js, Express, Next.js, Tailwind, PostgreSQL and MongoDB.";
// Shown under the title when the link is shared: short, and without repeating the title
const SHARE_DESCRIPTION =
  "I build ERP, CRM and AI-powered web apps, from secure APIs to polished interfaces. See my projects and get in touch.";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="description" content={DESCRIPTION} />
        <meta name="theme-color" content="#f6f9ff" />
        <link rel="canonical" href={SITE} />

        {/* Link previews (WhatsApp, LinkedIn, Facebook, X, Slack...) need absolute URLs */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Farhat Hussain" />
        <meta property="og:url" content={SITE} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={SHARE_DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:secure_url" content={OG_IMAGE} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="300" />
        <meta property="og:image:height" content="300" />
        <meta property="og:image:alt" content="Farhat Hussain logo" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={TITLE} />
        <meta name="twitter:description" content={SHARE_DESCRIPTION} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta name="author" content="Farhat Hussain" />

        {/* favicon.ico must exist at the root: many apps ask for it directly, and without it Netlify serves its own icon */}
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" type="image/svg+xml" href="/img/favicon.svg" />
        <link rel="icon" type="image/png" sizes="96x96" href="/img/favicon-96.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/img/favicon-192.png" />
        <link rel="apple-touch-icon" href="/img/apple-touch-icon.png" />

        <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: FIT }} />
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>
          <link rel="stylesheet" href={assets.fonts} />
        </noscript>

        {/* page script: downloads in parallel, runs once the HTML is parsed (same point as the old end-of-body script).
            In dev, pages/index.jsx loads it after hydration instead. */}
        {process.env.NODE_ENV !== "development" && <script src={assets.main} defer />}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
