// The page is plain HTML and CSS plus one script (see pages/_document.jsx); React adds nothing here, so Next ships
// no framework JavaScript for it (see config below). The markup is static and fully prerendered.
import { useEffect } from "react";
import Head from "next/head";
import assets from "../src/generated/assets.json";

export const config = { unstable_runtimeJS: false };

// `next dev` ignores the setting above and always hydrates the page. src/main.js changes the DOM, so running it
// before React is done makes hydration fail and React rebuild the page under it. In dev it therefore starts here,
// after hydration; the production build loads it from pages/_document.jsx and never runs this.
function useDevPageScript() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || document.getElementById("page-script")) return;
    const s = document.createElement("script");
    s.id = "page-script";
    s.src = assets.main;
    document.body.appendChild(s);
  }, []);
}

// Hero picture: true shows the portrait (public/img/profile.webp), false the 3D laptop.
const SHOW_PHOTO = false;

export default function Home() {
  useDevPageScript();
  return (
    <>
      <Head>
        <title>Farhat Hussain | Full Stack Developer</title>
      </Head>
      {/* soft glow that follows the cursor, under the 3D canvas */}
      <div id="spot" aria-hidden="true" className="tw-pointer-events-none tw-fixed tw-left-0 tw-top-0 tw-z-0 tw-hidden [@media(hover:hover)]:tw-block" style={{ width: "1120px", height: "1120px", willChange: "transform", transform: "translate(calc(50vw - 560px), calc(35vh - 560px))", background: "radial-gradient(560px circle at center, rgba(37, 99, 235, .14), rgba(37, 99, 235, .05) 40%, transparent 70%)" }} />
      {/* ambient backdrop: dot grid + slow colour blobs */}
      <div aria-hidden="true" className="tw-pointer-events-none tw-fixed tw-inset-0 tw-z-0 tw-overflow-hidden">
        {/* aurora: big slow blue light fields that turn a little with each section */}
        <div id="aurora">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="tw-absolute tw-inset-0 tw-opacity-60 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
        {/* soft glow that slides to whichever side the section's 3D model is on */}
        <div id="glow" className="tw-absolute tw-left-1/2 tw-top-[33%] tw-h-[min(48vw,620px)] tw-w-[min(48vw,620px)] -tw-translate-x-1/2 -tw-translate-y-1/2 tw-transition-[translate] tw-duration-[600ms] tw-ease-out">
          <div className="tw-h-full tw-w-full tw-rounded-full tw-bg-teal-200/35 tw-blur-3xl tw-animate-blob" />
        </div>
      </div>
      <div id="scene" aria-hidden="true" />
      {/* scroll progress */}
      <div className="tw-fixed tw-inset-x-0 tw-top-0 tw-z-30 tw-h-[2px]" aria-hidden="true">
        <div id="progress" className="tw-h-full tw-w-full tw-origin-left tw-bg-gradient-to-r tw-from-teal-400 tw-via-teal-500 tw-to-indigo-400 tw-transition-transform tw-duration-300" style={{ transform: "scaleX(0)" }} />
      </div>
      <header className="topbar">
        <a href="#home" className="brand tw-group" data-go="0" aria-label="Farhat Hussain, back to top">
          {" "}
          <img className="brand-logo tw-transition-transform tw-duration-500 group-hover:tw-rotate-[-6deg] group-hover:tw-scale-105 tw-drop-shadow-[0_8px_14px_rgba(24,24,27,.28)]" src="/img/logo.svg" alt="" width="38" height="38" />
          {" "}
          <span className="tw-flex tw-flex-col tw-leading-none">
            {" "}
            <span className="tw-text-[15px] tw-font-semibold tw-tracking-[-.02em] tw-text-zinc-900">
              Farhat Hussain
            </span>
            {" "}
            <span className="mono tw-mt-1 tw-text-[9.5px] tw-font-medium tw-uppercase tw-tracking-[.18em] tw-text-zinc-500">
              Full Stack Developer
            </span>
            {" "}
          </span>
          {" "}
        </a>
        <nav id="topnav" aria-label="Primary" className="tw-absolute tw-left-1/2 tw-top-1/2 tw-hidden -tw-translate-x-1/2 -tw-translate-y-1/2 tw-rounded-full tw-bg-zinc-900/[.045] tw-shadow-[inset_0_1px_2px_rgba(0,0,0,.06)] tw-items-center tw-gap-0.5 tw-rounded-full tw-p-1 lg:tw-flex">
          <span id="navPill" className="tw-absolute tw-bottom-1 tw-top-1 tw-rounded-full tw-bg-white tw-shadow-[0_1px_3px_rgba(0,0,0,.08),0_6px_16px_-6px_rgba(0,0,0,.12)] tw-transition-all tw-duration-500 tw-ease-out" />
        </nav>
        <div className="top-actions">
          <a href="#contact" className="pill-btn dark tw-shadow-lg tw-shadow-teal-600/25" data-go="5">
            Hire me
          </a>
        </div>
      </header>
      <nav className="dots lg:tw-hidden" id="dots" aria-label="Sections" />
      <main id="main" tabIndex="-1">
        {/* 0 · Hero */}
        <section id="home" data-title="Home">
          {SHOW_PHOTO && (
            <div className="hero-photo">
              <div className="portrait">
                <img src="/img/profile.webp" alt="Portrait of Farhat Hussain" width="720" height="720" fetchPriority="high" />
              </div>
            </div>
          )}
          <div className="hero-text">
            <span className="tw-inline-flex tw-items-center tw-gap-2 tw-rounded-full tw-border tw-border-solid tw-border-teal-200/80 tw-bg-white/70 tw-px-3 tw-py-1 tw-text-xs tw-font-medium tw-text-teal-800 tw-shadow-sm tw-backdrop-blur">
              {" "}
              <span className="tw-relative tw-flex tw-h-2 tw-w-2">
                {" "}
                <span className="tw-absolute tw-inline-flex tw-h-full tw-w-full tw-animate-ping tw-rounded-full tw-bg-teal-400 tw-opacity-75" />
                {" "}
                <span className="tw-relative tw-inline-flex tw-h-2 tw-w-2 tw-rounded-full tw-bg-teal-500" />
                {" "}
              </span>
              {" "}Available for freelance projects{" "}
            </span>
            {" "}
            <span className="hello">
              <span id="helloText">
                Hi, I'm Farhat Hussain
              </span>
            </span>
            <h1>
              Full Stack Developer
            </h1>
            <p className="typed" id="typed" data-text="I build complete web applications end to end, from secure APIs and well-designed databases to fast, polished interfaces people love to use. Whatever the idea, I take it from concept to launch." />
            <div className="hero-ctas">
              <a href="#projects" className="pill-btn dark !tw-px-5 !tw-py-2.5" data-go="2">
                View my work{" "}
                <i className="fa-solid fa-arrow-right" />
              </a>
              {" "}
              <a href="#contact" className="pill-btn !tw-px-5 !tw-py-2.5" data-go="5">
                <i className="fa-regular fa-paper-plane" />
                {" "}Get in touch
              </a>
              {" "}
              <span className="tw-hidden tw-items-center tw-gap-1.5 tw-pl-1 sm:tw-flex">
                {" "}
                <a href="https://github.com/farhathussaincs" target="_blank" rel="noopener" aria-label="GitHub" className="tw-grid tw-h-10 tw-w-10 tw-place-items-center tw-rounded-full tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/80 tw-text-zinc-600 tw-backdrop-blur tw-transition hover:-tw-translate-y-0.5 hover:tw-border-zinc-300 hover:tw-text-zinc-900">
                  <i className="fa-brands fa-github" />
                </a>
                {" "}
                <a href="https://www.linkedin.com/in/farhathussainchanna/" target="_blank" rel="noopener" aria-label="LinkedIn" className="tw-grid tw-h-10 tw-w-10 tw-place-items-center tw-rounded-full tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/80 tw-text-zinc-600 tw-backdrop-blur tw-transition hover:-tw-translate-y-0.5 hover:tw-border-[#0a66c2]/40 hover:tw-text-[#0a66c2]">
                  <i className="fa-brands fa-linkedin-in" />
                </a>
                {" "}
              </span>
            </div>
          </div>
          {/* tech marquee */}
          <div aria-hidden="true" className="tw-absolute tw-inset-x-0 tw-bottom-[2.5svh] tw-overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
            <div id="marquee" className="tw-flex tw-w-max tw-gap-3 tw-py-1 tw-animate-marquee hover:[animation-play-state:paused]" />
          </div>
        </section>
        {/* 1 · Skills */}
        <section id="skills" data-title="Skills">
          <h2 className="sec-title">
            Skills
          </h2>
          <div className="slot" />
          <div className="content">
            <div className="panel glass" data-tilt="3">
              <div className="tabs" role="tablist">
                <span className="tab-pill" id="tabPill" />
                {" "}
                <button className="tab" role="tab" aria-selected="true" data-tab="services">
                  Services
                </button>
                {" "}
                <button className="tab" role="tab" aria-selected="false" data-tab="tech">
                  Technologies
                </button>
              </div>
              <div className="grid" id="skillGrid" />
            </div>
          </div>
        </section>
        {/* 2 · Projects */}
        <section id="projects" className="model-right" data-title="Projects">
          <h2 className="sec-title">
            Projects
          </h2>
          <div className="content">
            <div className="carousel">
              <div className="viewport" id="viewport">
                <div className="ptrack" id="ptrack" />
              </div>
              <div className="controls">
                <button className="arrow" id="prev" aria-label="Previous project">
                  <i className="fa-solid fa-chevron-left" />
                </button>
                {" "}
                <span className="counter" id="counter" />
                {" "}
                <button className="arrow" id="next" aria-label="Next project">
                  <i className="fa-solid fa-chevron-right" />
                </button>
                {" "}
                <button className="pill-btn view-all" id="viewAll" aria-haspopup="dialog">
                  <i className="fa-solid fa-layer-group" />
                  {" "}View all
                </button>
              </div>
              <div className="tw-mt-3 tw-h-1 tw-w-40 tw-overflow-hidden tw-rounded-full tw-bg-zinc-200">
                <div id="pbar" className="tw-h-full tw-rounded-full tw-bg-gradient-to-r tw-from-teal-400 tw-to-indigo-400 tw-transition-all tw-duration-700" />
              </div>
            </div>
          </div>
          <div className="slot" />
          {/* every project at once; filled by src/main.js when first opened */}
          <dialog id="allProjects" className="all-projects" aria-labelledby="allTitle">
            <div className="all-head">
              <h3 id="allTitle">
                All projects
              </h3>
              <button className="all-close" id="allClose" aria-label="Close all projects">
                ×
              </button>
            </div>
            <div className="all-grid" id="allGrid" />
          </dialog>
        </section>
        {/* 3 · About */}
        <section id="about" data-title="About">
          <h2 className="sec-title">
            About
          </h2>
          <div className="slot" />
          <div className="content">
            <div className="tw-flex tw-w-full tw-max-w-[600px] tw-items-stretch tw-gap-5">
              <div className="tw-flex tw-min-w-0 tw-flex-1 tw-flex-col tw-gap-3">
                {/* live terminal */}
                <div className="tw-flex tw-flex-col tw-overflow-hidden tw-rounded-2xl tw-bg-zinc-950 tw-shadow-2xl tw-shadow-zinc-900/25 tw-ring-1 tw-ring-white/10">
                  <div className="tw-flex tw-items-center tw-gap-2 tw-border-0 tw-border-b tw-border-solid tw-border-white/10 tw-px-4 tw-py-2.5">
                    <span className="tw-h-2.5 tw-w-2.5 tw-rounded-full tw-bg-[#f87171]" />
                    {" "}
                    <span className="tw-h-2.5 tw-w-2.5 tw-rounded-full tw-bg-[#fbbf24]" />
                    {" "}
                    <span className="tw-h-2.5 tw-w-2.5 tw-rounded-full tw-bg-[#4ade80]" />
                    {" "}
                    <span className="mono term-user tw-ml-2 tw-text-[11.5px]">
                      farhat@karachi: ~
                    </span>
                    <span className="mono term-hint">
                      pick one ↓
                    </span>
                  </div>
                  <div className="tw-flex tw-gap-1.5 tw-overflow-x-auto tw-px-3 tw-pt-3" role="tablist" id="termTabs">
                    <button className="term-tab" role="tab">
                      whoami
                    </button>
                    {" "}
                    <button className="term-tab" role="tab">
                      cat proud.md
                    </button>
                    {" "}
                    <button className="term-tab" role="tab">
                      cat how-i-work.md
                    </button>
                  </div>
                  <div id="termBody" aria-live="polite" className="mono tw-h-[150px] tw-overflow-y-auto tw-px-4 tw-py-3 tw-text-[12px] tw-leading-relaxed md:tw-h-[230px] md:tw-text-[12.5px]" />
                </div>
                {/* stat tiles */}
                <div className="tw-grid tw-grid-cols-3 tw-gap-3">
                  <div className="tw-rounded-xl tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/80 tw-px-3 tw-py-2 tw-shadow-sm tw-backdrop-blur md:tw-py-3">
                    <b className="tw-block tw-text-xl tw-font-semibold tw-text-zinc-900 md:tw-text-2xl" data-count="12">
                      12
                    </b>
                    {" "}
                    <small className="tw-text-[12px] tw-text-zinc-500">
                      Projects
                    </small>
                  </div>
                  <div className="tw-rounded-xl tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/80 tw-px-3 tw-py-2 tw-shadow-sm tw-backdrop-blur md:tw-py-3">
                    <b className="tw-block tw-text-xl tw-font-semibold tw-text-zinc-900 md:tw-text-2xl" data-count="20">
                      20
                    </b>
                    {" "}
                    <small className="tw-text-[12px] tw-text-zinc-500">
                      Technologies
                    </small>
                  </div>
                  <div className="tw-rounded-xl tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/80 tw-px-3 tw-py-2 tw-shadow-sm tw-backdrop-blur md:tw-py-3">
                    <b className="tw-block tw-text-xl tw-font-semibold tw-text-zinc-900 md:tw-text-2xl" data-count="4">
                      4
                    </b>
                    {" "}
                    <small className="tw-text-[12px] tw-text-zinc-500">
                      Databases
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* 4 · Experience */}
        <section id="experience" className="model-right" data-title="Experience">
          <h2 className="sec-title">
            Experience
          </h2>
          <div className="content">
            <div className="tabs xp-tabs" role="tablist" aria-label="Experience">
              <span className="tab-pill" id="xpPill" />
              {" "}
              <button className="tab" role="tab" id="xpTabWork" aria-controls="xpWork" aria-selected="true">
                Work
              </button>
              {" "}
              <button className="tab" role="tab" id="xpTabEdu" aria-controls="xpEdu" aria-selected="false">
                Education
              </button>
            </div>
            <div className="xp-panes">
              <div className="timeline on" role="tabpanel" id="xpWork" aria-labelledby="xpTabWork">
                <div className="t-row">
                  <div className="t-date">
                    2025 – Present
                  </div>
                  <div className="t-node">
                    <span className="t-icon">
                      <img className="full-logo" src="/img/a-net-logo.webp" alt="A Net logo" width="256" height="256" />
                    </span>
                  </div>
                  <div className="t-text glass">
                    <b>
                      Full Stack Intern
                    </b>
                    <small>
                      ANET Cyber Solution
                    </small>
                  </div>
                </div>
                <div className="t-row">
                  <div className="t-date">
                    2024 – Present
                  </div>
                  <div className="t-node">
                    <span className="t-icon">
                      <i className="fiverr" style={{ "--c": "#1dbf73" }} aria-hidden="true">
                        fi
                      </i>
                    </span>
                  </div>
                  <div className="t-text glass">
                    <b>
                      Full Stack Developer
                    </b>
                    <small>
                      Fiverr · Freelance
                    </small>
                  </div>
                </div>
              </div>
              <div className="timeline" role="tabpanel" id="xpEdu" aria-labelledby="xpTabEdu">
                <div className="t-row">
                  <div className="t-date">
                    2022 – 2025
                  </div>
                  <div className="t-node">
                    <span className="t-icon">
                      <img src="/img/university-of-sindh-logo.webp" alt="University of Sindh logo" width="120" height="120" />
                    </span>
                  </div>
                  <div className="t-text glass">
                    <b>
                      Computer Science
                    </b>
                    <small>
                      University of Sindh, Jamshoro
                    </small>
                  </div>
                </div>
                <div className="t-row">
                  <div className="t-date">
                    2021 – 2022
                  </div>
                  <div className="t-node">
                    <span className="t-icon">
                      <img src="/img/sbte-logo.webp" alt="Sindh Board of Technical Education logo" width="120" height="120" />
                    </span>
                  </div>
                  <div className="t-text glass">
                    <b>
                      Diploma in Information Technology
                    </b>
                    <small>
                      Sindh Board of Technical Education
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="slot" />
        </section>
        {/* 5 · Contact */}
        <section id="contact" data-title="Contact">
          <h2 className="sec-title">
            Contact
          </h2>
          <div className="slot" />
          <div className="content">
            <div className="contact-card glass" data-tilt="5">
              <span className="max-md:tw-hidden tw-inline-flex tw-w-fit tw-items-center tw-gap-2 tw-rounded-full tw-bg-teal-50 tw-px-2.5 tw-py-1 tw-text-[11.5px] tw-font-medium tw-text-teal-800 tw-ring-1 tw-ring-teal-200/70">
                {" "}
                <span className="tw-h-1.5 tw-w-1.5 tw-rounded-full tw-bg-teal-500" />
                {" "}Open to freelance & full-time roles{" "}
              </span>
              <h2>
                Let's build something{" "}
                <span className="grad-text tw-animate-sheen">
                  together.
                </span>
              </h2>
              <p>
                Have a project, a role or a messy workflow to fix? Send me a message.
              </p>
              <div className="links">
                <a href="https://www.linkedin.com/in/farhathussainchanna/" target="_blank" rel="noopener">
                  <i className="fa-brands fa-linkedin" />
                  {" "}LinkedIn
                </a>
                {" "}
                <a href="https://github.com/farhathussaincs" target="_blank" rel="noopener">
                  <i className="fa-brands fa-github" />
                  {" "}GitHub
                </a>
                {" "}
                <a href="https://www.instagram.com/farhathussainchanna/" target="_blank" rel="noopener">
                  <i className="fa-brands fa-instagram" />
                  {" "}Instagram
                </a>
              </div>
              <form action="https://formspree.io/f/xovnqdbj" method="POST">
                {/* spam trap: people never see it, bots fill it in, Formspree then drops the message */}
                <input type="text" name="_gotcha" className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />
                <input type="text" name="name" placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength="100" required />
                {" "}
                <input type="email" name="email" placeholder="you@example.com" aria-label="Your email" autoComplete="email" maxLength="200" required />
                {" "}
                <textarea className="full" name="message" placeholder="Tell me about your project..." aria-label="Message" maxLength="5000" required />
                {" "}
                <button className="send full" type="submit">
                  <i className="fa-regular fa-paper-plane" />
                  {" "}Send message
                </button>
              </form>
            </div>
          </div>
          <p className="copyright">
            ©{" "}
            <span id="year" />
            {" "}Farhat Hussain · Karachi, Pakistan
          </p>
        </section>
      </main>
    </>
  );
}
