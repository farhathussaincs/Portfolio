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

const SITE = "https://farhathussain.netlify.app/";
const OG_IMAGE = "https://farhathussain.netlify.app/img/og-image.jpg?v=2";
const TITLE = "Farhat Hussain | Full Stack Developer";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta
          name="description"
          content="Farhat Hussain, Full Stack Developer in Karachi building production ERP, CRM and web apps with Node.js, Express, Next.js, Tailwind, PostgreSQL and MongoDB."
        />
        <meta name="theme-color" content="#f6f9ff" />
        <link rel="canonical" href={SITE} />

        {/* Link previews (WhatsApp, LinkedIn, Facebook, X, Slack...) need absolute URLs */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Farhat Hussain" />
        <meta property="og:url" content={SITE} />
        <meta property="og:title" content={TITLE} />
        <meta
          property="og:description"
          content="Production-ready ERP, CRM and web apps with Node.js, Next.js, PostgreSQL and MongoDB. See my projects and get in touch."
        />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:secure_url" content={OG_IMAGE} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Farhat Hussain, Full Stack Developer" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={TITLE} />
        <meta
          name="twitter:description"
          content="Production-ready ERP, CRM and web apps with Node.js, Next.js, PostgreSQL and MongoDB."
        />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta name="author" content="Farhat Hussain" />

        <link rel="icon" type="image/svg+xml" href="/img/favicon.svg" />
        <link rel="icon" type="image/png" sizes="180x180" href="/img/apple-touch-icon.png" />
        <link rel="apple-touch-icon" href="/img/apple-touch-icon.png" />

        <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>
          <link rel="stylesheet" href={assets.fonts} />
        </noscript>

        {/* page script: downloads in parallel, runs once the HTML is parsed (same point as the old end-of-body script) */}
        <script src={assets.main} defer />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
