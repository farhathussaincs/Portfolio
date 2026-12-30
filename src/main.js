const main = document.getElementById('main');
const sections = [...main.querySelectorAll('section')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = x => x * x * (3 - 2 * x);

// ---------- Section navigation ----------
const dotsNav = document.getElementById('dots');
sections.forEach((s, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', s.dataset.title);
    b.innerHTML = `<span>${s.dataset.title}</span>`;
    b.onclick = () => goTo(i);
    dotsNav.appendChild(b);
});
const dotBtns = [...dotsNav.children];
const topnav = document.getElementById('topnav'), navPill = document.getElementById('navPill');
sections.forEach((s, i) => {
    const a = document.createElement('a');
    a.href = '#' + s.id; a.className = 'nav-link'; a.textContent = s.dataset.title;
    a.onclick = e => { e.preventDefault(); goTo(i); };
    topnav.appendChild(a);
});
const navLinks = [...topnav.querySelectorAll('.nav-link')];

// Scroll position and sizes are read once per scroll event / resize and reused everywhere, the 3D loop
// included. Reading scrollTop, clientHeight or offsetLeft right after a class change makes the browser
// lay the whole page out again mid-frame; doing that several times per frame was what dropped frames
// while switching sections.
let pageW = innerWidth, pageH = main.clientHeight, scrollPos = main.scrollTop, scrollMax = 1, navPos = [];
const measure = () => {
    pageW = innerWidth; pageH = main.clientHeight;
    scrollMax = Math.max(1, main.scrollHeight - pageH);
    // the active link only changes colour, so link positions only move on resize or font swap
    navPos = navLinks.map(l => [l.offsetLeft, l.offsetWidth]);
};
const moveNavPill = () => {
    const p = navPos[Math.max(0, activeIdx)];
    if (!p) return;
    navPill.style.left = p[0] + 'px';
    navPill.style.width = p[1] + 'px';
};
const progress = document.getElementById('progress'), glow = document.getElementById('glow');
let goRun = 0;
const goTo = i => {
    const to = i * pageH, from = scrollPos, run = ++goRun, t0 = performance.now(), ms = 380;
    if (reduce) return main.scrollTo({ top: to });
    main.style.scrollSnapType = 'none';
    main.style.scrollBehavior = 'auto';
    (function step(now) {
        if (run !== goRun) return;
        const p = clamp((now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
        main.scrollTop = scrollPos = from + (to - from) * e;
        if (p < 1) return requestAnimationFrame(step);
        main.style.scrollSnapType = main.style.scrollBehavior = '';
    })(t0);
};
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goTo(+a.dataset.go); }));

let activeIdx = -1;
let onSection = () => { };
// A section's own animations (terminal typing, counters, screenshot loading) start once the swipe has
// settled, so they don't compete with it for the main thread.
let scrolling = false, sectionDue = -1;
const aurora = document.getElementById('aurora');
function updateActive() {
    scrollPos = main.scrollTop; // the one layout read per scroll event, before anything below changes the page
    progress.style.transform = `scaleX(${clamp(scrollPos / scrollMax)})`;
    const i = Math.round(scrollPos / pageH);
    if (i === activeIdx) return;
    activeIdx = i;
    if (scrolling) sectionDue = i; else onSection(i);
    // only the aurora uses --sec: set on <html> it made every element on the page recheck its styles
    aurora?.style.setProperty('--sec', i);
    sections.forEach((s, k) => s.classList.toggle('active', k === i));
    dotBtns.forEach((b, k) => b.classList.toggle('on', k === i));
    navLinks.forEach((l, k) => l.classList.toggle('on', k === i));
    moveNavPill();
    // follow the 3D model: centre for the hero, then left / right per section (phones: always centred above the content)
    // (pageW, not innerWidth: reading innerWidth here, after the class changes, forces a style recalc on phones)
    const side = pageW < 768 ? .5 : [.5, .19, .82, .19, .82, .2][i] ?? .5;
    glow.style.translate = `${(side - .5) * 100}vw ${i === 0 || pageW < 768 ? 0 : 19}vh`;
}
let movingTimer;
const rootCls = document.documentElement.classList;
const settle = () => {
    scrolling = false;
    rootCls.remove('moving');
    if (sectionDue >= 0) { const i = sectionDue; sectionDue = -1; onSection(i); }
};
main.addEventListener('scroll', () => {
    scrolling = true;
    updateActive(); // reads first, then writes
    if (!rootCls.contains('moving')) rootCls.add('moving');
    clearTimeout(movingTimer);
    movingTimer = setTimeout(settle, 140);
}, { passive: true });
// Phones fire 'resize' whenever the address bar slides in or out mid-swipe. Sections are 100svh, so
// that changes nothing here; re-aligning then would cancel the swipe. Only act on a real size change.
addEventListener('resize', () => {
    if (innerWidth === pageW && main.clientHeight === pageH) return;
    measure();
    main.scrollTop = scrollPos = activeIdx * pageH; moveNavPill();
});
if (document.fonts) document.fonts.ready.then(() => { measure(); moveNavPill(); });
measure();
updateActive();
main.focus({ preventScroll: true });

// ---------- Typewriter ----------
const typed = document.getElementById('typed'), full = typed.dataset.text;
if (reduce) typed.textContent = full;
else {
    let n = 0;
    (function type() {
        typed.textContent = full.slice(0, n);
        if (n++ < full.length) setTimeout(type, 16 + Math.random() * 28);
    })();
}

// ---------- Hero greeting + title: split into 3D letters, the last words shaded teal → indigo ----------
const ink = [16, 42, 86], from = [37, 99, 235], to = [56, 189, 248];
let chI = 0;
function split3d(el, base, hl) {
    const words = el.textContent.trim().split(' ');
    const hlLen = words.slice(-hl).join('').length;
    let h = 0;
    el.innerHTML = words.map((word, wi) => `<span class="word">${[...word].map(ch => {
        let c = base;
        if (wi >= words.length - hl) { const t = hlLen > 1 ? h++ / (hlLen - 1) : 0; c = from.map((v, j) => Math.round(v + (to[j] - v) * t)); }
        return `<span class="ch" style="--i:${chI++};--c:rgb(${c})">${ch}</span>`;
    }).join('')}</span>`).join(' ');
}
split3d(document.getElementById('helloText'), [51, 65, 85], 2);
split3d(document.querySelector('.hero-text h1'), ink, 1);

// ---------- Skills: tabs + flip cards ----------
const skills = {
    services: [
        ['Full Stack Apps', 'fa-solid fa-layer-group', '#60a5fa', 'Complete web apps, from database to polished UI'],
        ['Frontend', 'fa-solid fa-display', '#8fb3f0', 'Fast, accessible interfaces in React and Next.js'],
        ['Backend & APIs', 'fa-solid fa-plug', '#b49ae8', 'Secure, scalable REST APIs with Node.js and Express'],
        ['Database Design', 'fa-solid fa-database', '#7fc9d8', 'Clean, efficient PostgreSQL and MongoDB models'],
        ['AI Integration', 'fa-solid fa-robot', '#a78bfa', 'LLM features like chat, summaries and smart search'],
        ['AI Chatbots & RAG', 'fa-solid fa-brain', '#c3a4f0', 'Assistants that answer from your own data'],
        ['AI Automation', 'fa-solid fa-bolt', '#f2b880', 'Workflows that turn hours of manual work into seconds'],
        ['SaaS & Business Apps', 'fa-solid fa-building', '#d8a25e', 'Multi-tenant platforms, ERP, CRM and admin panels'],
        ['Dashboards', 'fa-solid fa-chart-column', '#f0a0a8', 'Reports, charts and analytics people can trust'],
        ['Auth & Security', 'fa-solid fa-user-shield', '#86c79a', 'Logins, role-based access and protected data'],
        ['Responsive Design', 'fa-solid fa-mobile-screen', '#7dd3fc', 'Layouts that work beautifully on every screen'],
        ['Integrations', 'fa-solid fa-link', '#e8b07c', 'Third-party APIs and services wired into your app']
    ],
    tech: [
        ['Node.js', 'fa-brands fa-node-js', '#6cc070', 'Server-side JavaScript for APIs and services'],
        ['Express.js', 'fa-solid fa-route', '#64748b', 'Routing, middleware and REST endpoints'],
        ['Next.js', 'fa-solid fa-n', '#111827', 'Full stack React apps with fast rendering'],
        ['React', 'fa-brands fa-react', '#61b8d8', 'Component-driven, interactive interfaces'],
        ['Tailwind CSS', 'fa-solid fa-wind', '#4fb3c9', 'Utility-first styling for clean, consistent UI'],
        ['PostgreSQL', 'fa-solid fa-database', '#6a8fc7', 'Relational data for ERP and reporting'],
        ['MongoDB', 'fa-solid fa-leaf', '#6aaa64', 'Document storage for flexible app data'],
        ['Redis', 'fa-solid fa-bolt', '#d9534f', 'Caching to keep the ERP fast'],
        ['Supabase', 'fa-solid fa-cube', '#3ecf8e', 'Postgres backend for the AI chatbot'],
        ['pgvector', 'fa-solid fa-diagram-project', '#38bdf8', 'Vector embeddings for semantic search'],
        ['Groq API', 'fa-solid fa-microchip', '#f0883e', 'Fast LLM inference for AI features'],
        ['MySQL', 'fa-solid fa-table', '#e3a25b', 'Relational databases for desktop and Spring apps'],
        ['JavaScript', 'fa-brands fa-js', '#e0c341', 'ES6+ across the whole stack'],
        ['TypeScript', 'fa-solid fa-t', '#4f7fc4', 'Typed JavaScript for safer code'],
        ['Java', 'fa-brands fa-java', '#e07a5f', 'OOP foundations, Swing and JavaFX'],
        ['Spring Boot', 'fa-solid fa-seedling', '#77b55a', 'Layered REST backends with JPA'],
        ['Python', 'fa-brands fa-python', '#5a8fd0', 'Flask services and automation scripts'],
        ['Git & GitHub', 'fa-brands fa-github', '#334155', 'Version control and collaboration'],
        ['Postman', 'fa-solid fa-paper-plane', '#ef8a5a', 'API design, testing and docs'],
        ['Angular', 'fa-brands fa-angular', '#d9534f', 'Structured front-end applications']
    ]
};
const grid = document.getElementById('skillGrid'), pill = document.getElementById('tabPill');
const tabs = [...document.querySelectorAll('#skills .tab')];
const techGroups = {
    Frontend: ['Next.js', 'React', 'Angular', 'Tailwind CSS'],
    Backend: ['Node.js', 'Express.js', 'Spring Boot', 'Groq API'],
    Databases: ['PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'Supabase', 'pgvector'],
    Languages: ['JavaScript', 'TypeScript', 'Java', 'Python'],
    Tools: ['Git & GitHub', 'Postman']
};
// self-check: every technology sits in exactly one group
console.assert(Object.values(techGroups).flat().sort().join() === skills.tech.map(t => t[0]).sort().join(), 'techGroups out of sync with skills.tech');
const skillCard = ([name, icon, color, desc], i) => `
        <button class="flip" style="--c:${color};--d:${(i * .035).toFixed(3)}s" aria-label="${name}: ${desc}">
            <span class="flip-in">
                <span class="face front"><i class="${icon}"></i><span class="lbl">${name}</span></span>
                <span class="face back">${desc}</span>
            </span>
        </button>`;
function renderSkills(key) {
    grid.innerHTML = key === 'tech'
        ? Object.entries(techGroups).map(([g, names]) => `<h3 class="grp">${g}</h3>` +
            names.map(n => skillCard(skills.tech.find(t => t[0] === n), skills.tech.findIndex(t => t[0] === n))).join('')).join('')
        : skills[key].map(skillCard).join('');
    grid.scrollTop = 0;
}
function setTab(t) {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    pill.style.left = t.offsetLeft + 'px';
    pill.style.width = t.offsetWidth + 'px';
    renderSkills(t.dataset.tab);
}
tabs.forEach(t => t.onclick = () => setTab(t));
grid.addEventListener('click', e => { const f = e.target.closest('.flip'); if (f) f.classList.toggle('on'); });
setTab(tabs[0]);
const syncTabPill = () => { const t = tabs.find(x => x.getAttribute('aria-selected') === 'true'); pill.style.left = t.offsetLeft + 'px'; pill.style.width = t.offsetWidth + 'px'; };
addEventListener('resize', syncTabPill);
if (document.fonts) document.fonts.ready.then(syncTabPill);

// ---------- Experience: Work / Education switch ----------
const xpTabs = [...document.querySelectorAll('.xp-tabs .tab')], xpPill = document.getElementById('xpPill');
function setXp(t) {
    xpTabs.forEach(x => {
        x.setAttribute('aria-selected', x === t);
        document.getElementById(x.getAttribute('aria-controls')).classList.toggle('on', x === t);
    });
    xpPill.style.left = t.offsetLeft + 'px';
    xpPill.style.width = t.offsetWidth + 'px';
}
const syncXpPill = () => setXp(xpTabs.find(x => x.getAttribute('aria-selected') === 'true'));
xpTabs.forEach(t => t.onclick = () => setXp(t));
syncXpPill();
addEventListener('resize', syncXpPill);
if (document.fonts) document.fonts.ready.then(syncXpPill);

// ---------- Projects: flip-card carousel ----------
const GH = 'https://github.com/farhathussaincs';
const projects = [
    { title: 'ERP + CRM SaaS', kicker: 'Multi-company · SaaS', poster: 'erp', icon: 'fa-solid fa-building', c: '#2563eb', stat: ['fa-solid fa-users-gear', 'Multi-tenant'],
      desc: 'Each company gets its own workspace and sees only its own data. Leads become customers, quotations, invoices and payments, and suppliers, purchase orders and inventory are tracked too. Double-entry journals feed the trial balance, P&L and balance sheet, with role-based access and approvals for big discounts and expenses.',
      tags: ['Next.js', 'Tailwind', 'Node.js', 'Express', 'PostgreSQL', 'Redis'], demo: true },
    { title: 'SSB Reporting', kicker: 'School Specific Budget · Fix', poster: 'ssb', icon: 'fa-solid fa-file-invoice-dollar', c: '#e8a46c', stat: ['fa-solid fa-file-export', 'Excel + PDF'],
      desc: 'An existing School Specific Budget system whose reporting area I fixed. All records now load into one table and can be downloaded as Excel or PDF.',
      tags: ['Reporting', 'Excel export', 'PDF export'], demo: true },
    { title: 'AI Chatbot', kicker: 'Full stack · AI', img: 'projects/ai-chatbot-chat.webp', icon: 'fa-solid fa-robot', c: '#a78bfa', stat: ['fa-solid fa-brain', 'RAG'],
      desc: 'An AI assistant powered by the Groq API. Past conversations are stored as vector embeddings with pgvector in Supabase, so the bot retrieves relevant history before answering the next message.',
      tags: ['Next.js', 'Tailwind', 'Node.js', 'Express', 'Supabase', 'pgvector', 'Groq'], code: GH },
    { title: 'URL Shortener', kicker: 'Full stack · Analytics', img: 'projects/url-shortener-home.webp', icon: 'fa-solid fa-link', c: '#60a5fa', stat: ['fa-solid fa-chart-simple', 'Clicks'],
      desc: 'Converts long URLs into short links of under 7 characters, redirects visitors to the original address and tracks each click with its referrer.',
      tags: ['Next.js', 'Tailwind', 'Node.js', 'Express', 'MongoDB'], code: GH },
    { title: 'Lab Monitoring System', kicker: 'Web · Systems', poster: 'lab', icon: 'fa-solid fa-network-wired', c: '#38bdf8', stat: ['fa-solid fa-display', 'Real-time'],
      desc: 'Remote software deployment and lab control: push files to client machines by IP, run actions (shutdown, restart, lock, USB control) and watch CPU, RAM, storage and online status live.',
      tags: ['Python', 'Flask', 'MySQL', 'WinRM', 'Sockets', 'Bootstrap'], code: GH },
    { title: 'Food Delivery Backend', kicker: 'Backend · REST API', img: 'projects/springboot.webp', icon: 'fa-solid fa-utensils', c: '#77b55a', stat: ['fa-solid fa-layer-group', 'Layered'],
      desc: 'A RESTful backend for a food delivery platform with Admin and User roles, built on a clean Controller, Service and Repository architecture.',
      tags: ['Spring Boot', 'Spring Data JPA', 'MySQL', 'REST'], code: GH + '/food-delivery-backend-springboot' },
    { title: 'PixStock', kicker: 'Web · Frontend', img: 'projects/pixstock.webp', icon: 'fa-solid fa-image', c: '#4fb3c9', stat: ['fa-solid fa-globe', 'Live'],
      desc: 'A stock-media website for browsing high-quality photos, vectors and illustrations, with a responsive layout and search-first hero.',
      tags: ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap'], live: 'https://farhathusssain.github.io/PixStock/', code: GH + '/PixStock' },
    { title: 'Water Management System', kicker: 'Desktop · Java', img: 'projects/WaterManagementSystem.webp', icon: 'fa-solid fa-droplet', c: '#60a5fa', stat: ['fa-solid fa-desktop', 'Desktop'],
      desc: 'A desktop application for managing shop-based water distribution, with printable reports.',
      tags: ['Java', 'Java Swing', 'MySQL', 'JasperReports'] },
    { title: 'Library Management System', kicker: 'Desktop · Java', img: 'projects/LibraryManagementSystem.webp', icon: 'fa-solid fa-book', c: '#e8b07c', stat: ['fa-solid fa-desktop', 'Desktop'],
      desc: 'Manages books, members and issue/return records for a library.',
      tags: ['Java', 'Java Swing', 'MySQL'] },
    { title: 'Hospital Management System', kicker: 'Desktop · Java', img: 'projects/Hospitalsystem.webp', icon: 'fa-solid fa-hospital', c: '#ef8a7a', stat: ['fa-solid fa-desktop', 'Desktop'],
      desc: 'Handles patients, doctors and appointments for a hospital front desk.',
      tags: ['Java', 'JavaFX', 'MySQL'] },
    { title: 'Plot Registration System', kicker: 'Desktop · Java', img: 'projects/Plotbuy&sale.webp', icon: 'fa-solid fa-map-location-dot', c: '#86c79a', stat: ['fa-solid fa-desktop', 'Desktop'],
      desc: 'Records plot buying and selling with owner details and registration history.',
      tags: ['Java', 'Java Swing', 'MySQL'] },
    { title: 'System Control', kicker: 'Desktop · Java', img: 'projects/Systemproject.webp', icon: 'fa-solid fa-microchip', c: '#64748b', stat: ['fa-solid fa-desktop', 'Desktop'],
      desc: 'Shows live system details such as OS, Java version, processor count and memory usage.',
      tags: ['Java', 'Java Swing'] }
];
const posters = {
    erp: `<div class="poster erp"><div class="ptop"><b><i class="fa-solid fa-building"></i> Acme Co. workspace</b><span>3 companies</span></div>
        <div class="kpi-row"><div><small>Leads</small><b>128</b></div><div><small>Invoices</small><b>342</b></div><div><small>Net profit</small><b>+18%</b></div></div>
        <div class="pbars">${[42, 66, 52, 80, 60, 74, 56, 70].map(h => `<i style="height:${h}%"></i>`).join('')}</div>
        <div class="ledger"><span>Trial balance</span><em>Dr 1.24M = Cr 1.24M</em></div></div>`,
    ssb: `<div class="poster ssb"><div class="ptop"><b>SSB · All records</b><span><i class="fa-solid fa-file-excel"></i> Excel</span><span><i class="fa-solid fa-file-pdf"></i> PDF</span></div>
        <div class="table">${[['School', 'Head', 'Amount'], ['GHS-01', 'Salaries', '210,000'], ['GHS-02', 'Books', '48,500'], ['GHS-03', 'Repairs', '35,200'], ['GHS-04', 'Utilities', '22,900'], ['GHS-05', 'Sports', '12,400']]
            .map((r, i) => `<div class="${i ? '' : 'th'}">${r.map(c => `<span>${c}</span>`).join('')}</div>`).join('')}</div></div>`,
    lab: `<div class="poster lab"><div class="ptop"><b>Lab 3 · Machines</b><span>11 online</span></div>
        <div class="machines">${['PC-01', 'PC-02', 'PC-03', 'PC-04', 'PC-05', 'PC-06', 'PC-07', 'PC-08'].map((n, i) =>
            `<div class="${i === 5 ? 'off' : ''}"><em>${n}</em><s style="--v:${[62, 35, 80, 48, 22, 0, 70, 54][i]}%"></s><s style="--v:${[40, 58, 30, 66, 50, 0, 44, 72][i]}%"></s></div>`).join('')}</div></div>`
};
const esc = s => s.replace(/&/g, '&amp;');
// show the live/demo links on the back of each card (no GitHub source buttons)
const links = p => {
    const a = [
        p.live && `<a class="pbtn" href="${p.live}" target="_blank" rel="noopener"><i class="fa-solid fa-globe"></i> Live site</a>`,
        p.demo && `<a class="pbtn" href="mailto:farhathussaincs@gmail.com?subject=${encodeURIComponent('Demo request: ' + p.title)}"><i class="fa-regular fa-paper-plane"></i> Request a demo</a>`
    ].filter(Boolean);
    return a.length ? `<div class="pbtn-row">${a.join('')}</div>` : '';
};
const ptrack = document.getElementById('ptrack');
ptrack.innerHTML = projects.map((p, i) => {
    return `<div class="pslide"><div class="pcard" style="--c:${p.c}" data-tilt="8" role="group" aria-label="${p.title}, project ${i + 1} of ${projects.length}">
        <div class="pcard-in">
            <div class="face front">
                <div class="pimg">${p.img ? `<img data-src="${esc(p.img)}" alt="${p.title} screenshot" width="720" height="450" decoding="async">` : posters[p.poster]}</div>
                <div class="pinfo"><span class="kicker">${p.kicker}</span><h3>${p.title}</h3>
                    <div class="tags">${p.tags.slice(0, 4).map(t => `<span>${t}</span>`).join('')}</div>
                    <span class="flip-hint"><i class="fa-solid fa-rotate"></i> Tap for details</span></div>
            </div>
            <div class="face back">
                <div class="phead"><span class="picon" style="--c:${p.c}"><i class="${p.icon}"></i></span><h3>${p.title}</h3>
                    <span class="stat"><i class="${p.stat[0]}"></i> ${p.stat[1]}</span></div>
                <p class="pdesc">${p.desc}</p>
                <div class="tags">${p.tags.map(t => `<span>${t}</span>`).join('')}</div>
                ${links(p)}
                <button class="unflip">← BACK</button>
            </div>
        </div></div></div>`;
}).join('');

const cards = [...ptrack.querySelectorAll('.pcard')];
const slides = [...ptrack.querySelectorAll('.pslide')];
const counter = document.getElementById('counter');
// screenshots load only once the visitor heads towards Projects, then the current card ±2
let pIdx = 0, pageReady = false;
const warmProjects = () => {
    const n = projects.length;
    for (let o = -2; o <= 2; o++) {
        const img = slides[(pIdx + o + n) % n].querySelector('img[data-src]');
        if (img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    }
};
function showProject(i) {
    const n = projects.length;
    pIdx = (i + n) % n;
    if (pageReady) warmProjects();
    slides.forEach((sl, k) => {
        let o = k - pIdx;
        if (o > n / 2) o -= n;
        if (o < -n / 2) o += n;
        const a = Math.abs(o);
        sl.style.transform = `translateX(${o * 62}%) translateZ(${-a * 240}px) rotateY(${-o * 40}deg)`;
        sl.style.opacity = a > 2 ? 0 : 1 - a * .35;
        sl.classList.toggle('side', a > 0);
        // side cards stay clickable (to bring them forward) but out of the tab order
        cards[k].inert = a > 1;
        cards[k].setAttribute('aria-hidden', a > 0);
        cards[k].querySelectorAll('a, button').forEach(el => a > 0 ? el.setAttribute('tabindex', '-1') : el.removeAttribute('tabindex'));
        cards[k].classList.remove('on');
    });
    counter.innerHTML = `<b>${String(pIdx + 1).padStart(2, '0')}</b> / ${String(n).padStart(2, '0')}`;
    document.getElementById('pbar').style.width = ((pIdx + 1) / n * 100) + '%';
}
document.getElementById('prev').onclick = () => showProject(pIdx - 1);
document.getElementById('next').onclick = () => showProject(pIdx + 1);
ptrack.addEventListener('click', e => {
    const card = e.target.closest('.pcard');
    if (card && cards.indexOf(card) !== pIdx) { e.preventDefault(); return showProject(cards.indexOf(card)); }
    if (e.target.closest('a')) return;
    if (!card) return;
    if (e.target.closest('.unflip')) card.classList.remove('on');
    else if (!card.classList.contains('on')) card.classList.add('on');
});
// swipe between projects
const vp = document.getElementById('viewport');
let sx = null;
vp.addEventListener('pointerdown', e => sx = e.clientX);
vp.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) showProject(pIdx + (dx < 0 ? 1 : -1));
});
showProject(0);

// "View all": every project in a grid; picking one closes it and brings that card to the front
const allBox = document.getElementById('allProjects'), allGrid = document.getElementById('allGrid');
document.getElementById('viewAll').onclick = () => {
    if (!allGrid.children.length) allGrid.innerHTML = projects.map((p, i) => `<button class="all-card" data-i="${i}" style="--c:${p.c}">
        <div class="pimg">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" decoding="async">` : posters[p.poster]}</div>
        <div class="all-info"><span class="kicker">${p.kicker}</span><b>${p.title}</b><small>${p.tags.slice(0, 3).join(' · ')}</small></div></button>`).join('');
    allBox.showModal();
    allGrid.scrollTop = 0;
};
document.getElementById('allClose').onclick = () => allBox.close();
allBox.addEventListener('click', e => {
    if (e.target === allBox) return allBox.close(); // the dimmed area around it
    const card = e.target.closest('.all-card');
    if (card) { allBox.close(); showProject(+card.dataset.i); }
});

// ---------- 3D tilt + glare on cards (mouse only) ----------
if (!reduce && matchMedia('(hover: hover)').matches) document.querySelectorAll('[data-tilt]').forEach(el => {
    const max = +el.dataset.tilt;
    el.classList.add('tilt');
    el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add('tilting');
        el.style.setProperty('--ry', ((x - .5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - y) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => {
        el.classList.remove('tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
    });
});

// ---------- Tailwind touches: tech marquee, title underlines, cursor glow ----------
const chips = skills.tech.map(([name, icon, color]) => `<span class="tw-inline-flex tw-items-center tw-gap-2 tw-whitespace-nowrap tw-rounded-full tw-border tw-border-solid tw-border-zinc-200 tw-bg-white/70 tw-px-3.5 tw-py-1.5 tw-text-[13px] tw-font-medium tw-text-zinc-700 tw-shadow-sm tw-backdrop-blur"><i class="${icon}" style="color:${color}"></i>${name}</span>`).join('');
document.getElementById('marquee').innerHTML = chips + chips;
document.querySelectorAll('.sec-title').forEach(t => {
    const n = sections.indexOf(t.closest('section'));
    t.insertAdjacentHTML('afterbegin', `<span class="eyebrow">${String(n).padStart(2, '0')} / ${String(sections.length - 1).padStart(2, '0')}</span>`);
    t.insertAdjacentHTML('beforeend',
        '<span class="tw-mx-auto tw-mt-2 tw-block tw-h-[3px] tw-w-10 tw-rounded-full tw-bg-teal-500"></span>');
});
const spot = document.getElementById('spot');
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
    spot.style.transform = `translate(${e.clientX - 560}px, ${e.clientY - 560}px)`;
}, { passive: true });

// ---------- Hero parallax ----------
const heroText = document.querySelector('#home .hero-text');
let heroPt = null;
if (!reduce) addEventListener('pointermove', e => {
    if (!heroPt) requestAnimationFrame(() => {
        heroText.style.setProperty('--mx', (heroPt.x / innerWidth - .5).toFixed(3));
        heroText.style.setProperty('--my', (heroPt.y / innerHeight - .5).toFixed(3));
        heroPt = null;
    });
    heroPt = { x: e.clientX, y: e.clientY };
}, { passive: true });

// ---------- About: terminal that types out each command ----------
const termCmds = [
    {
        cmd: 'whoami', out: [
            [['name     ', 'k'], ['Farhat Hussain', 'v']],
            [['role     ', 'k'], ['Full Stack Developer', 'v']],
            [['based    ', 'k'], ['Karachi, Pakistan', 'v']],
            [['focus    ', 'k'], ['Full stack web apps + AI integration', 'v']],
            [['stack    ', 'k'], ['Next.js · Node.js · PostgreSQL · AI/LLMs', 's']]
        ]
    },
    {
        cmd: 'cat proud.md', out: [
            [["# What I'm proud of", 'h']],
            [['▸ ', 'a'], ['A multi-company ERP + CRM SaaS where each business gets its own workspace,', 'v']],
            [['  ', 'a'], ['from leads and invoices to double-entry accounting.', 'm']],
            [['▸ ', 'a'], ['Fixed the reporting area of the SSB system, so every record', 'v']],
            [['  ', 'a'], ['can be exported to Excel and PDF.', 'm']]
        ]
    },
    {
        cmd: 'cat how-i-work.md', out: [
            [['# How I work', 'h']],
            [['▸ ', 'a'], ['I care about the parts users never see:', 'v']],
            [['  ✓ ', 'g'], ['clean data models', 'v']],
            [['  ✓ ', 'g'], ['sensible permissions', 'v']],
            [['  ✓ ', 'g'], ['secure APIs', 'v']],
            [['▸ ', 'a'], ['Then I make the interface on top of them fast and simple.', 'v']],
            [['▸ ', 'a'], ['Where it helps, I add AI that saves people real time.', 'v']]
        ]
    }
];
const termTabs = [...document.querySelectorAll('#termTabs .term-tab')];
const termBody = document.getElementById('termBody');
const caretEl = document.createElement('span'); caretEl.className = 'term-caret';
const PROMPT = 'farhat@karachi:~$ ';
let tIdx = 0, tRun = 0, stickQueued = false;
// keep the newest line in view: once per frame, not after every typed character (each read of
// scrollHeight after a text change is a full layout)
const stickBottom = () => {
    if (stickQueued) return;
    stickQueued = true;
    requestAnimationFrame(() => { stickQueued = false; termBody.scrollTop = termBody.scrollHeight; });
};
function runCmd(i, instant = reduce) {
    tIdx = (i + termCmds.length) % termCmds.length;
    termTabs.forEach((b, k) => { b.classList.toggle('on', k === tIdx); b.setAttribute('aria-selected', k === tIdx); });
    // narrow phones: the tab row scrolls sideways; keep the active tab in view
    const row = termTabs[tIdx].parentElement;
    if (row.scrollWidth > row.clientWidth) {
        const tr = termTabs[tIdx].getBoundingClientRect(), rr = row.getBoundingClientRect();
        row.scrollTo({ left: row.scrollLeft + tr.left - rr.left - (rr.width - tr.width) / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
    const run = ++tRun, lines = [[[PROMPT, 'p'], [termCmds[tIdx].cmd, 'c']], ...termCmds[tIdx].out];
    termBody.innerHTML = '';
    let li = 0, si = 0, ci = 0, div = null, span = null;
    (function step() {
        if (run !== tRun) return;
        if (li >= lines.length) {
            const d = document.createElement('div');
            d.innerHTML = `<span class="t-p">${PROMPT}</span>`;
            d.appendChild(caretEl); termBody.appendChild(d);
            stickBottom();
            return;
        }
        const segs = lines[li], [text, cls] = segs[si];
        if (!div) { div = document.createElement('div'); termBody.appendChild(div); }
        if (!span) { span = document.createElement('span'); span.className = 't-' + cls; div.appendChild(span); div.appendChild(caretEl); }
        // the prompt appears at once, the command is typed by hand, the output streams fast
        const n = instant || (li === 0 && si === 0) ? text.length : li === 0 ? 1 : 3;
        span.textContent += text.slice(ci, ci + n); ci += n;
        if (ci >= text.length) { ci = 0; span = null; if (++si >= segs.length) { si = 0; li++; div = null; } }
        stickBottom();
        if (instant) return step();
        setTimeout(step, li === 0 ? 70 : li === 1 && !div ? 380 : !div ? 80 : 14);
    })();
}
termTabs.forEach((b, k) => b.onclick = () => runCmd(k));

// stat tiles count up
function countUp() {
    document.querySelectorAll('[data-count]').forEach(el => {
        const to = +el.dataset.count, t0 = performance.now();
        if (reduce) return el.textContent = to;
        (function f(now) {
            const p = clamp((now - t0) / 1200);
            el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(f);
        })(t0);
    });
}
onSection = i => {
    if (i >= 1 && !pageReady) { pageReady = true; warmProjects(); }
    if (i === 3) { runCmd(tIdx); countUp(); }
};
// fill the (off-screen) terminal once the page is idle, not while it is opening; skip if About already ran it
(window.requestIdleCallback || setTimeout)(() => { if (!tRun) runCmd(0, true); });

// Keyboard: arrows move projects / terminal commands when their section is active
addEventListener('keydown', e => {
    if (e.target.closest('input, textarea') || allBox.open) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (activeIdx === 2) showProject(pIdx + d);
    if (activeIdx === 3) runCmd(tIdx + d);
});

document.getElementById('year').textContent = new Date().getFullYear();

// Contact form: send in place instead of leaving the site for Formspree's page
const form = document.querySelector('.contact-card form'), sendBtn = form.querySelector('.send'), sendHTML = sendBtn.innerHTML;
form.addEventListener('submit', async e => {
    e.preventDefault();
    sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!r.ok) throw 0;
        form.reset();
        sendBtn.textContent = '✓ Sent, thanks! I\'ll reply soon.';
    } catch {
        // keep what they typed so nothing is lost
        sendBtn.textContent = 'Could not send. Please try again or use LinkedIn.';
    }
    setTimeout(() => { sendBtn.innerHTML = sendHTML; sendBtn.disabled = false; }, 4000);
});

// =====================================================================
// 3D scene: one low-poly model per section, morphing as you scroll
// =====================================================================
// Lets the browser handle input and draw a frame between pieces of the 3D setup, so building the scene
// never freezes the page for long (it used to be two 200 ms+ blocks right after load, far more on phones).
const breathe = () => new Promise(r => (window.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));
async function startScene() {
    if (!window.THREE) return;
    const host = document.getElementById('scene');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: !lowEnd, alpha: true, powerPreference: lowEnd ? 'low-power' : 'default', failIfMajorPerformanceCaveat: true }); } catch (e) { return; }
    renderer.setPixelRatio(maxRatio);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
    camera.position.set(0, 0, 14);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xc7d7f0, .72));
    const sun = new THREE.DirectionalLight(0xffffff, .78);
    sun.position.set(5, 9, 7);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, .25);
    fill.position.set(-6, 2, 4);
    scene.add(fill);

    const mats = {};
    const M = (c, o) => mats[c + (o ? JSON.stringify(o) : '')] ||= new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .78, metalness: .04, flatShading: true }, o));
    const box = (p, w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c); m.position.set(x, y, z); p.add(m); return m; };
    const cyl = (p, rt, rb, h, c, x = 0, y = 0, z = 0, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c)); m.position.set(x, y, z); p.add(m); return m; };

    // soft contact shadow under each model
    const shadowTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, 'rgba(0,0,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = r; g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    })();
    const shadow = (p, w, d) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = .005; p.add(m); return m;
    };

    // Animated "code editor" screen texture, shared by the laptop and the desk monitor
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 320;
    const sg = sc.getContext('2d');
    const screenTex = new THREE.CanvasTexture(sc);
    const code = [
        [0, [[5, '#c4b5fd'], [9, '#dbeafe'], [3, '#94a3b8'], [10, '#86efac']]],
        [1, [[6, '#93c5fd'], [12, '#dbeafe']]],
        [1, [[5, '#c4b5fd'], [7, '#dbeafe'], [14, '#fcd34d']]],
        [2, [[9, '#dbeafe'], [6, '#7dd3fc'], [8, '#86efac']]],
        [2, [[4, '#f9a8d4'], [11, '#dbeafe']]],
        [1, [[2, '#94a3b8']]],
        [1, [[6, '#93c5fd'], [8, '#dbeafe'], [12, '#86efac']]],
        [2, [[7, '#c4b5fd'], [10, '#dbeafe'], [5, '#fcd34d']]],
        [0, [[2, '#94a3b8']]]
    ];
    const totalChars = code.reduce((a, [, s]) => a + s.reduce((b, [n]) => b + n, 0), 0);
    function drawScreen(t) {
        sg.fillStyle = '#111827'; sg.fillRect(0, 0, 512, 320);
        sg.fillStyle = '#1e293b'; sg.fillRect(0, 0, 512, 26);
        ['#f87171', '#fbbf24', '#4ade80'].forEach((c, i) => { sg.fillStyle = c; sg.beginPath(); sg.arc(16 + i * 16, 13, 5, 0, 7); sg.fill(); });
        sg.fillStyle = '#182030'; sg.fillRect(0, 26, 90, 294);
        for (let i = 0; i < 7; i++) { sg.fillStyle = i === 2 ? '#2563eb' : '#334155'; sg.fillRect(14, 46 + i * 26, i === 2 ? 58 : 50, 8); }
        let budget = Math.floor((t * 34) % (totalChars + 60));
        code.forEach(([ind, segs], li) => {
            let x = 108 + ind * 18; const y = 46 + li * 24;
            sg.fillStyle = '#334155'; sg.fillRect(100 - 4, y, 3, 8);
            for (const [n, c] of segs) {
                const k = Math.max(0, Math.min(n, budget)); budget -= n;
                if (k > 0) { sg.fillStyle = c; sg.fillRect(x, y, k * 7, 8); }
                x += n * 7 + 7;
            }
        });
        // mini chart
        sg.fillStyle = '#1a2233'; sg.fillRect(392, 200, 104, 104);
        for (let i = 0; i < 6; i++) {
            const h = 20 + 50 * (.5 + .5 * Math.sin(t * 1.4 + i * 1.1));
            sg.fillStyle = i % 2 ? '#38bdf8' : '#2563eb';
            sg.fillRect(402 + i * 15, 294 - h, 10, h);
        }
        screenTex.needsUpdate = true;
    }
    drawScreen(0);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });

    // The hero shows either the laptop or the portrait (SHOW_PHOTO in pages/index.jsx). With the portrait,
    // its 3D slot stays empty and nothing is drawn behind it.
    const heroPhoto = !!document.querySelector('.hero-photo');
    const emptySlot = () => { const g = new THREE.Group(); g.userData.base = { ry: 0, rx: 0, y: 0 }; return g; };

    // ---- 0 · Laptop ----
    function laptop() {
        const g = new THREE.Group();
        box(g, 3.2, .16, 2.2, '#d5deea', 0, .08, 0);
        box(g, 3.12, .03, 2.12, '#94a3b8', 0, 0, 0);
        for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++)
            box(g, .19, .05, .18, '#334155', -1.32 + c * .22, .18, -.86 + r * .22);
        box(g, 1.0, .02, .6, '#c3cedd', 0, .17, .62);
        const hinge = new THREE.Group(); hinge.position.set(0, .16, -1.08); g.add(hinge);
        box(hinge, 3.2, 2.1, .09, '#d5deea', 0, 1.05, 0);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 1.85), screenMat);
        scr.position.set(0, 1.07, .05); hinge.add(scr);
        shadow(g, 5, 3.6);
        g.userData.hinge = hinge;
        g.userData.base = { ry: -.55, rx: .22, y: -.9 };
        return g;
    }

    // ---- 1 · Server rack (skills) ----
    function rack() {
        const g = new THREE.Group();
        box(g, 1.8, 3.3, 1.3, '#334155', 0, 1.65, 0);
        box(g, 1.9, .12, 1.4, '#1e293b', 0, 3.33, 0);
        const leds = [];
        const ledCols = ['#4ade80', '#2563eb', '#38bdf8', '#fbbf24'];
        for (let i = 0; i < 6; i++) {
            const y = .42 + i * .5;
            box(g, 1.56, .4, .06, '#e2e8f0', 0, y, .66);
            for (let v = 0; v < 5; v++) box(g, .5, .025, .02, '#94a3b8', .32, y - .1 + v * .05, .7);
            for (let l = 0; l < 3; l++) {
                const m = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: ledCols[(i + l) % 4] }));
                m.position.set(-.6 + l * .14, y, .71); g.add(m); leds.push(m);
            }
        }
        // floating data packets
        const pk = [];
        ['#2563eb', '#38bdf8', '#e8b07c'].forEach((c, i) => { const m = box(g, .26, .26, .26, c, 0, 0, 0); pk.push(m); });
        shadow(g, 3.2, 2.6);
        g.userData.leds = leds; g.userData.pk = pk;
        g.userData.base = { ry: .55, rx: .12, y: -1.75 };
        return g;
    }

    // ---- 2 · App showcase (projects) ----
    // A browser window builds an app piece by piece, a cursor clicks its button, the result syncs to the phone,
    // then it flies apart and the next app is built: dashboard, online shop, AI chat. Changing project skips ahead.
    function showcase() {
        const g = new THREE.Group();
        box(g, 3.4, .14, 2.4, '#cbd5e1', 0, .07, 0);
        // browser window on a stand
        box(g, .16, .8, .16, '#94a3b8', -.3, .54, -.4);
        box(g, .9, .05, .5, '#94a3b8', -.3, .17, -.4);
        const win = new THREE.Group(); win.position.set(-.3, 1.95, -.4); g.add(win);
        box(win, 3.0, 2.0, .1, '#ffffff', 0, 0, 0);
        box(win, 3.0, .26, .12, '#1e293b', 0, .87, 0);
        ['#ef8a7a', '#fbbf24', '#4ade80'].forEach((c, i) => box(win, .09, .09, .02, c, -1.3 + i * .16, .87, .07));
        box(win, 1.3, .1, .02, '#475569', .25, .87, .07);

        // floating phone
        const phone = new THREE.Group(); phone.position.set(1.4, 1.2, .55); g.add(phone);
        box(phone, .72, 1.38, .09, '#1e293b', 0, 0, 0);
        box(phone, .62, 1.22, .02, '#ffffff', 0, 0, .05);

        // One app: its window pieces [w, h, colour, x, y, layer], its phone pieces, and the button the cursor clicks
        const app = (pieces, small, button) => {
            const page = new THREE.Group(), mini = new THREE.Group(); win.add(page); phone.add(mini);
            const parts = pieces.map(([w, h, c, x, y, layer = 0]) => {
                const z = .06 + layer * .02;
                return { m: box(page, w, h, .02, c, x, y, z), w, h, x, y, z };
            });
            small.forEach(([w, h, c, x, y, layer = 0]) => box(mini, w, h, .02, c, x, y, .065 + layer * .015));
            return { page, mini, parts, button: parts[button] };
        };
        const bars = [.3, .5, .38, .62, .46, .7];
        const apps = [
            // dashboard
            app([
                [.6, 1.7, '#1e3a8a', -1.17, -.13], ...[0, 1, 2, 3, 4].map(k => [.4, .07, k === 1 ? '#38bdf8' : '#6483c9', -1.17, .5 - k * .22, 1]),
                ...['#2563eb', '#38bdf8', '#e8b07c'].flatMap((c, k) => [[.62, .36, '#eef2f7', -.42 + k * .7, .5], [.3, .09, c, -.54 + k * .7, .53, 1]]),
                [2.02, 1.0, '#eef2f7', .28, -.3], ...bars.map((h, k) => [.17, h, k % 2 ? '#38bdf8' : '#2563eb', -.5 + k * .25, -.7 + h / 2, 1]),
                [.36, .15, '#16a34a', -.48, .05, 1]
            ], [[.52, .3, '#dbeafe', 0, .38], ...[.2, .34, .26, .44].map((h, k) => [.09, h, k % 2 ? '#38bdf8' : '#2563eb', -.18 + k * .12, -.22 + h / 2, 1]), [.52, .12, '#16a34a', 0, -.46]], 19),
            // online shop
            app([
                [2.8, .6, '#2563eb', 0, .36], [1.1, .1, '#ffffff', -.7, .5, 1], [.7, .07, '#bfdbfe', -.9, .33, 1], [.55, .5, '#e8b07c', .9, .36, 1],
                ...['#38bdf8', '#ef8a7a', '#86c79a'].flatMap((c, k) => [[.84, .86, '#eef2f7', -.96 + k * .96, -.46], [.7, .4, c, -.96 + k * .96, -.27, 1], [.44, .06, '#94a3b8', -1.09 + k * .96, -.56, 1], [.3, .12, k === 1 ? '#2563eb' : '#1e293b', -.76 + k * .96, -.76, 1]])
            ], [[.52, .3, '#2563eb', 0, .38], [.24, .34, '#38bdf8', -.14, .02], [.24, .34, '#ef8a7a', .14, .02], [.24, .2, '#86c79a', -.14, -.29], [.24, .2, '#e8b07c', .14, -.29], [.52, .12, '#1e293b', 0, -.49]], 11),
            // AI chat
            app([
                [.7, 1.7, '#0f172a', -1.12, -.13], ...[0, 1, 2, 3].map(k => [.5, .12, k ? '#334155' : '#2563eb', -1.12, .52 - k * .2, 1]),
                [1.0, .24, '#2563eb', .86, .52], [.8, .05, '#dbeafe', .86, .52, 1],
                [.2, .2, '#7c3aed', -.56, .18], [1.3, .46, '#eef2f7', .24, .06], [1.1, .05, '#94a3b8', .2, .18, 1], [.95, .05, '#94a3b8', .12, .07, 1], [.6, .05, '#94a3b8', -.05, -.04, 1],
                [.7, .22, '#2563eb', 1.01, -.36],
                [1.2, .2, '#e2e8f0', -.06, -.78], [.24, .2, '#7c3aed', .42, -.78, 1]
            ], [[.36, .16, '#2563eb', .08, .42], [.42, .3, '#e2e8f0', -.05, .12], [.3, .05, '#94a3b8', -.08, .18, 1], [.24, .05, '#94a3b8', -.11, .07, 1], [.3, .14, '#2563eb', .11, -.17], [.52, .12, '#7c3aed', 0, -.46]], 14)
        ];

        // mouse pointer, click ripple
        const arrow = new THREE.Shape();
        [[0, 0], [0, -.4], [.1, -.31], [.17, -.46], [.24, -.43], [.17, -.28], [.3, -.28]].forEach(([x, y], k) => arrow[k ? 'lineTo' : 'moveTo'](x, y));
        const cursor = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: .04, bevelEnabled: false }), M('#0f172a')); win.add(cursor);
        const ripple = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 6, 28), new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, depthWrite: false })); win.add(ripple);

        // "done" message that pops out of the window's corner after the click
        const toast = new THREE.Group(); win.add(toast);
        box(toast, 1.0, .34, .05, '#ffffff'); box(toast, .05, .34, .06, '#16a34a', -.5, 0, 0);
        const tick = cyl(toast, .09, .09, .03, '#16a34a', -.33, 0, .035, 16); tick.rotation.x = Math.PI / 2;
        box(toast, .035, .06, .02, '#ffffff', -.36, -.01, .06).rotation.z = .8; box(toast, .035, .1, .02, '#ffffff', -.315, .005, .06).rotation.z = -.7;
        box(toast, .5, .06, .02, '#334155', .08, .06, .03); box(toast, .36, .05, .02, '#94a3b8', .01, -.06, .03);

        // data travelling from the window to the phone
        const from = new THREE.Vector3(.7, 2.2, -.2), to = new THREE.Vector3(1.4, 1.5, .62);
        const sync = new THREE.QuadraticBezierCurve3(from, new THREE.Vector3(1.6, 2.9, .5), to);
        const dots = [0, 1, 2, 3, 4].map(k => { const m = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? '#38bdf8' : '#2563eb' })); g.add(m); return m; });

        // build progress along the front of the base: blue while building, green once it is live
        box(g, 3.0, .06, .02, '#94a3b8', 0, .07, 1.205);
        const bar = box(g, 1, .06, .02, new THREE.MeshBasicMaterial({ color: '#2563eb' }), 0, .07, 1.22);
        const blue = new THREE.Color('#2563eb'), green = new THREE.Color('#22c55e');

        // stacked component blocks
        const blocks = [['#2563eb', .5], ['#38bdf8', .4], ['#e8b07c', .3]].map(([c, s], i) => box(g, s, s, s, c, -1.35, .14 + [.25, .7, 1.05][i], .7));
        [[1.35, -.85], [-1.45, -.9]].forEach(([x, z]) => {
            cyl(g, .05, .05, .25, '#a16207', x, .27, z, 6);
            const c = new THREE.Mesh(new THREE.ConeGeometry(.24, .55, 7), M('#86c79a')); c.position.set(x, .67, z); g.add(c);
        });
        shadow(g, 4.6, 3.4);

        const CLICK = 2.7, END = 6.2, NEXT = 7.1;
        const back = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // overshoots a little, then settles
        const mix = (a, b, v) => a + (b - a) * v;
        const pop = (age, at, len = .45) => Math.max(.001, back(clamp((age - at) / len)));
        let cur = 0, prev = 0, start = 0, seen = pIdx;
        g.userData.animate = t => {
            let age = reduce ? 4 : t - start; // reduced motion: a still picture of a finished app
            if (!reduce) {
                // another project was picked: take this app apart as soon as it has been built
                if (pIdx !== seen && age > 1.7) { seen = pIdx; if (age < END) { start = t - END; age = END; } }
                if (age > NEXT) { prev = cur; cur = (cur + 1) % apps.length; start = t; age = 0; }
            }
            const A = apps[cur], leave = smooth(clamp((age - END) / .35));
            apps.forEach((a, k) => { a.page.visible = k === cur; a.mini.visible = k === (age > .5 ? cur : prev); });

            A.parts.forEach((p, k) => {
                const e = back(clamp((age - .1 - k * .045) / .6)), o = smooth(clamp((age - END - k * .015) / .5)), away = 1 - e + o;
                // a turning piece needs room behind it, or it would cut through the window
                const rx = away * .9, ry = away * (k % 2 ? 1.2 : -1.2), room = Math.abs(Math.sin(ry)) * p.w / 2 + Math.abs(Math.sin(rx)) * p.h / 2;
                p.m.position.set(p.x * (1 + away * .35), p.y * (1 + away * .5) + away * .2, p.z + Math.max(0, away) * 1.1 + room);
                p.m.rotation.set(rx, ry, 0);
                p.m.scale.setScalar(Math.max(.001, e * (1 - o)));
            });
            // living details: chart bars rise and fall, the chat's answer is typed
            if (cur === 0) bars.forEach((h, k) => {
                const p = A.parts[13 + k], v = 1 + Math.sin(t * 2.2 + k * 1.3) * .22 * clamp(age - 1.6) * (1 - leave);
                p.m.scale.y *= v; p.m.position.y += h * (v - 1) / 2;
            });
            if (cur === 2) [9, 10, 11].forEach((n, k) => {
                const p = A.parts[n], w = p.m.geometry.parameters.width, v = Math.max(.02, clamp((age - CLICK - .2 - k * .5) / .5));
                p.m.scale.x *= v; p.m.position.x -= w * (1 - v) / 2;
            });

            // pointer glides to the button and presses it
            const B = A.button, go = smooth(clamp((age - 1.5) / 1)), press = clamp(1 - Math.abs(age - CLICK) / .16);
            cursor.position.set(mix(1.5, B.x, go) + Math.sin(t * 1.5) * .03, mix(-1.1, B.y, go) + Math.sin(go * Math.PI) * .25, .22 - press * .08);
            cursor.scale.setScalar(Math.max(.001, clamp((age - 1.3) / .3) * (1 - leave)) * (1 - press * .15));
            B.m.scale.multiplyScalar(1 - press * .15);
            const rp = clamp((age - CLICK) / .7);
            ripple.visible = rp > 0 && rp < 1;
            ripple.position.set(B.x, B.y, .13); ripple.scale.setScalar(.3 + rp * 1.6); ripple.material.opacity = 1 - rp;

            const tp = pop(age, CLICK + .25) * (1 - leave);
            toast.scale.setScalar(Math.max(.001, tp)); toast.position.set(1.05, .98 + Math.sin(t * 1.6) * .03, .4);

            const flow = clamp((age - CLICK - .2) / 1.8);
            dots.forEach((d, k) => {
                const v = flow * 1.6 - k * .13;
                d.visible = v > 0 && v < 1;
                if (d.visible) sync.getPoint(v, d.position);
            });

            // the phone turns once to show the new app, and nods when the data lands
            phone.rotation.y = -.35 + (reduce ? 0 : smooth(clamp(age / 1)) * Math.PI * 2);
            phone.position.y = 1.2 + Math.sin(t * 1.3) * .08;
            phone.scale.setScalar(1 + Math.sin(clamp((age - CLICK - .9) / .6) * Math.PI) * .09);

            const done = Math.max(.001, clamp(age / CLICK) * (1 - leave));
            bar.scale.x = 3 * done; bar.position.x = -1.5 + 1.5 * done;
            bar.material.color.copy(blue).lerp(green, clamp((age - CLICK) / .3));

            // blocks lift off one another, turn a quarter and stack up again
            const lift = smooth(clamp(Math.sin(t * 1.1) * 1.4)), turn = Math.floor(t * 1.1 / (Math.PI * 2)) + smooth(clamp((t * 1.1 % (Math.PI * 2)) / Math.PI));
            blocks.forEach((b, k) => { b.position.y = .14 + [.25, .7, 1.05][k] + lift * k * .17; b.rotation.y = k * .4 + turn * (k % 2 ? -1 : 1) * Math.PI / 2; });
            win.rotation.y = Math.sin(t * .7) * .05;
        };
        g.userData.animate(0);
        g.userData.base = { ry: -.45, rx: .14, y: -1.5 };
        return g;
    }

    // ---- 4 · Desk setup (experience) ----
    function desk() {
        const g = new THREE.Group();
        box(g, 3.0, .12, 1.5, '#d9a66c', 0, 1.3, 0);
        [[-1.38, -.62], [1.38, -.62], [-1.38, .62], [1.38, .62]].forEach(([x, z]) => box(g, .1, 1.24, .1, '#b98552', x, .62, z));
        box(g, .14, .4, .1, '#334155', -.2, 1.56, -.35);
        box(g, .5, .04, .3, '#334155', -.2, 1.38, -.35);
        box(g, 1.7, 1.0, .07, '#1e293b', -.2, 2.2, -.38);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.58, .88), screenMat); scr.position.set(-.2, 2.2, -.34); g.add(scr);
        box(g, 1.0, .04, .32, '#e2e8f0', -.2, 1.38, .25);
        cyl(g, .13, .11, .26, '#ef8a7a', .95, 1.49, .2);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(.07, .022, 6, 10), M('#ef8a7a')); handle.position.set(1.09, 1.5, .2); g.add(handle);
        cyl(g, .17, .13, .3, '#e8b07c', 1.05, 1.51, -.4);
        const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 0), M('#86c79a')); leaves.position.set(1.05, 1.86, -.4); g.add(leaves);
        // chair
        box(g, .9, .1, .85, '#334155', -.2, .78, 1.05);
        box(g, .9, .85, .1, '#334155', -.2, 1.25, 1.45);
        cyl(g, .05, .05, .72, '#64748b', -.2, .38, 1.05, 6);
        box(g, .7, .05, .08, '#64748b', -.2, .03, 1.05);
        box(g, .08, .05, .7, '#64748b', -.2, .03, 1.05);
        shadow(g, 4, 3.4);
        g.userData.base = { ry: -.65, rx: .16, y: -1.55 };
        g.userData.leaves = leaves;
        return g;
    }

    // ---- 3 · Chibi anime Farhat (about) ----
    function avatar() {
        const g = new THREE.Group();
        const skin = '#f1c7a3', hair = '#1b1e2b', hoodie = '#2b2f3a', jeans = '#33476b';
        const S = c => M(c, { flatShading: false, roughness: .55 });
        const sph = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), typeof c === 'string' ? S(c) : c);
            m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m;
        };
        const tube = (p, rt, rb, h, c, x, y, z) => {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 20), S(c));
            m.position.set(x, y, z); p.add(m); return m;
        };

        // sneakers + legs
        [-.19, .19].forEach(x => {
            sph(g, .19, '#ffffff', x, .1, .06, 1, .62, 1.45);
            box(g, .34, .05, .5, M('#2563eb', { flatShading: false }), x, .025, .06);
            tube(g, .135, .15, .72, jeans, x, .52, 0);
        });

        // hoodie body, shoulders, hood and drawstrings
        tube(g, .38, .46, .92, hoodie, 0, 1.3, 0);
        sph(g, .385, hoodie, 0, 1.74, 0, 1, .42, .92);
        box(g, .62, .2, .06, M('#232733', { flatShading: false }), 0, 1.06, .42);
        const hood = new THREE.Mesh(new THREE.TorusGeometry(.24, .085, 12, 24), S('#3a3f4d'));
        hood.rotation.x = Math.PI / 2 - .25; hood.position.set(0, 1.84, -.04); g.add(hood);
        [-.09, .09].forEach(x => tube(g, .014, .014, .3, '#dbeafe', x, 1.6, .4));
        // "</>" patch on the chest
        const lc = document.createElement('canvas'); lc.width = 128; lc.height = 64;
        const lg = lc.getContext('2d');
        lg.fillStyle = '#2563eb'; lg.font = 'bold 46px "Geist Mono", monospace'; lg.textAlign = 'center'; lg.textBaseline = 'middle';
        lg.fillText('</>', 64, 34);
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true }));
        patch.position.set(0, 1.4, .418); g.add(patch);

        // arms (pivot at the shoulder so they can wave)
        const arms = [-.47, .47].map(x => {
            const a = new THREE.Group(); a.position.set(x, 1.68, 0); g.add(a);
            tube(a, .12, .11, .72, hoodie, 0, -.34, 0);
            tube(a, .115, .115, .08, '#3a3f4d', 0, -.72, 0);
            sph(a, .12, skin, 0, -.82, 0);
            return a;
        });

        tube(g, .1, .11, .2, skin, 0, 1.86, 0);

        // big chibi head
        const head = new THREE.Group(); head.position.set(0, 2.38, 0); g.add(head);
        sph(head, .56, skin, 0, 0, 0, 1, .96, .94);
        [-.55, .55].forEach(x => sph(head, .09, skin, x, -.02, 0, .6, 1, 1));

        // anime eyes: dark almond, teal iris, two highlights
        const eyes = [-.2, .2].map(x => {
            const e = new THREE.Group(); e.position.set(x, -.05, .465); e.rotation.y = x * .9; e.scale.setScalar(1.28); head.add(e);
            sph(e, .1, '#16181f', 0, 0, 0, .78, 1.12, .35);
            sph(e, .062, M('#1d4ed8', { flatShading: false, roughness: .3 }), 0, -.02, .026, .85, 1.05, .3);
            sph(e, .03, M('#ffffff', { flatShading: false, emissive: '#ffffff', emissiveIntensity: .6 }), -.028, .04, .045, 1, 1, .4);
            sph(e, .014, M('#ffffff', { flatShading: false, emissive: '#ffffff', emissiveIntensity: .6 }), .03, -.045, .045, 1, 1, .4);
            return e;
        });
        [-.2, .2].forEach(x => { const b = box(head, .17, .028, .02, M(hair, { flatShading: false }), x, .13, .5); b.rotation.z = x > 0 ? -.12 : .12; b.rotation.y = x * .9; });
        const blush = new THREE.MeshStandardMaterial({ color: '#f08a8a', transparent: true, opacity: .45, roughness: .9 });
        [-.31, .31].forEach(x => { const b = sph(head, .07, blush, x, -.15, .43, 1.3, .6, .3); b.rotation.y = x * 1.2; });
        const smile = new THREE.Mesh(new THREE.TorusGeometry(.06, .013, 6, 16, Math.PI), M('#9a4a3a', { flatShading: false }));
        smile.rotation.z = Math.PI; smile.position.set(0, -.2, .505); head.add(smile);

        // spiky anime hair: cap, back volume, spikes and bangs
        const hairMat = M(hair, { flatShading: false, roughness: .4, metalness: .15 });
        const cap = new THREE.Mesh(new THREE.SphereGeometry(.6, 28, 16, 0, Math.PI * 2, 0, Math.PI * .5), hairMat);
        cap.position.set(0, .06, -.04); cap.scale.set(1, .95, 1); head.add(cap);
        sph(head, .57, hairMat, 0, -.02, -.12, 1.02, .98, .9);
        const spike = (x, y, z, rx, rz, len = .5, r = .16) => {
            const c = new THREE.Mesh(new THREE.ConeGeometry(r, len, 8), hairMat);
            c.position.set(x, y, z); c.rotation.set(rx, 0, rz); head.add(c);
        };
        // hair tufts poking out from under the cap at the sides and back
        spike(.56, .08, -.05, -.1, -1.75, .34, .13);
        spike(-.56, .08, -.05, -.1, 1.75, .34, .13);
        spike(.5, .02, .18, .1, -2.1, .28, .11);
        spike(-.5, .02, .18, .1, 2.1, .28, .11);
        spike(0, .1, -.6, -1.75, 0, .38, .15);
        spike(.3, .08, -.54, -1.7, -.5, .34, .13);
        spike(-.3, .08, -.54, -1.7, .5, .34, .13);

        // baseball cap: dark crown, teal brim + band + button, "FH" on the front panel
        const capDark = M('#1f2430', { flatShading: false, roughness: .7 });
        const capTeal = M('#1d4ed8', { flatShading: false, roughness: .6 });
        const crown = new THREE.Mesh(new THREE.SphereGeometry(.64, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5), capDark);
        crown.position.set(0, .16, -.02); crown.scale.set(1, .82, 1.02); head.add(crown);
        const band = new THREE.Mesh(new THREE.TorusGeometry(.64, .028, 8, 40), capTeal);
        band.rotation.x = Math.PI / 2; band.position.set(0, .165, -.02); band.scale.set(1, 1.02, 1); head.add(band);
        sph(head, .06, capTeal, 0, .16 + .64 * .82, -.02, 1, .6, 1);
        // seams running over the crown
        [0, Math.PI / 3, -Math.PI / 3].forEach(r => {
            const seam = new THREE.Mesh(new THREE.TorusGeometry(.645, .007, 4, 40, Math.PI), M('#2f3645', { flatShading: false }));
            seam.rotation.y = r; seam.position.set(0, .16, -.02); seam.scale.set(1, .82, 1); head.add(seam);
        });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .035, 32, 1, false, -Math.PI / 2, Math.PI), capTeal);
        brim.position.set(0, .22, .44); brim.scale.set(.95, 1, 1.1); brim.rotation.x = .1; head.add(brim);
        const fc = document.createElement('canvas'); fc.width = 128; fc.height = 96;
        const fg = fc.getContext('2d');
        fg.font = 'bold 64px "Geist", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle';
        fg.fillStyle = '#ffffff'; fg.fillText('F', 46, 52);
        fg.fillStyle = '#7dd3fc'; fg.fillText('H', 84, 52);
        const capLogo = new THREE.Mesh(new THREE.PlaneGeometry(.26, .195), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true }));
        capLogo.position.set(0, .4, .6); capLogo.rotation.x = -.45; head.add(capLogo);

        shadow(g, 2.2, 1.6);
        g.userData.arms = arms; g.userData.head = head; g.userData.eyes = eyes;
        g.userData.base = { ry: .45, rx: .06, y: -1.75 };
        return g;
    }

    // ---- 5 · Paper plane (contact) ----
    function plane() {
        const g = new THREE.Group();
        const geo = new THREE.BufferGeometry();
        const v = [0, 0, 1.3, -1.0, .05, -.9, 0, 0, -.9, 0, 0, 1.3, 0, 0, -.9, 1.0, .05, -.9, 0, 0, 1.3, 0, -.32, -.9, 0, 0, -.9];
        geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        geo.computeVertexNormals();
        const pl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cbd5e1', emissiveIntensity: .25, side: THREE.DoubleSide, flatShading: true, roughness: .6 }));
        pl.scale.setScalar(.85);
        const pivot = new THREE.Group(); pivot.add(pl); g.add(pivot);
        const trail = [];
        for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.04, 6, 4), new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true })); g.add(d); trail.push(d); }
        const clouds = [[-1.3, .3, -.6, .5], [1.4, -.6, -.3, .42], [.2, 1.3, -1.2, .36]].map(([x, y, z, s]) => {
            const c = new THREE.Group(); c.position.set(x, y, z);
            [[0, 0, 0, 1], [.7, -.1, 0, .75], [-.65, -.12, 0, .7], [.25, .35, 0, .7]].forEach(([a, b, d, k]) => {
                const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.42 * k, 0), M('#dfe3ea')); m.position.set(a, b, d); c.add(m);
            });
            c.scale.setScalar(s * 1.15); g.add(c); return c;
        });
        g.userData.pivot = pivot; g.userData.trail = trail; g.userData.clouds = clouds;
        g.userData.base = { ry: 0, rx: .45, y: 0 };
        return g;
    }

    const models = [];
    for (const make of [heroPhoto ? emptySlot : laptop, rack, showcase, avatar, desk, plane]) { models.push(make()); await breathe(); }
    const sizes = [1.05, .95, 1.1, .95, .95, 1];
    const holders = models.map(m => { const h = new THREE.Group(); h.add(m); m.position.y = m.userData.base.y; scene.add(h); return h; });

    // ---- 4D polytopes: one per section, rotating through the 4th dimension, projected into 3D ----
    const shapes4 = {
        tesseract: () => [...Array(16)].map((_, n) => [0, 1, 2, 3].map(b => n >> b & 1 ? 1 : -1)),
        cell24: () => { const v = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = [0, 0, 0, 0]; p[i] = a; p[j] = b; v.push(p); } return v; },
        cell16: () => { const v = []; for (let i = 0; i < 4; i++) for (const a of [-1, 1]) { const p = [0, 0, 0, 0]; p[i] = a; v.push(p); } return v; },
        cliffordTorus: () => { const v = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = i / 4 * Math.PI, b = j / 4 * Math.PI; v.push([Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]); } return v; },
        cell5: () => { const r10 = 1 / Math.sqrt(10), r6 = 1 / Math.sqrt(6), r3 = 1 / Math.sqrt(3); return [[r10, r6, r3, 1], [r10, r6, r3, -1], [r10, r6, -2 * r3, 0], [r10, -Math.sqrt(1.5), 0, 0], [-2 * Math.sqrt(.4), 0, 0, 0]]; }
    };
    const rodGeo = new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true);
    const jointGeo = new THREE.SphereGeometry(.055, 10, 8);
    const dist4 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
    function polytope(verts) {
        const R = Math.max(...verts.map(v => Math.hypot(...v)));
        verts = verts.map(v => v.map(c => c * 1.8 / R));
        let dmin = Infinity;
        for (let a = 0; a < verts.length; a++) for (let b = a + 1; b < verts.length; b++) dmin = Math.min(dmin, dist4(verts[a], verts[b]));
        const edges = [];
        for (let a = 0; a < verts.length; a++) for (let b = a + 1; b < verts.length; b++) if (dist4(verts[a], verts[b]) < dmin * 1.01) edges.push([a, b]);
        // near side of the 4th axis teal, far side indigo
        const mats = ['#2563eb', '#38bdf8'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
        const g = new THREE.Group(); scene.add(g);
        const rods = edges.map(() => { const m = new THREE.Mesh(rodGeo, mats[0]); g.add(m); return m; });
        const joints = verts.map(() => { const m = new THREE.Mesh(jointGeo, mats[0]); g.add(m); return m; });
        return { g, verts, edges, rods, joints, mats, p3: verts.map(() => new THREE.Vector3()) };
    }
    // the hero keeps just the laptop, so it has no 4D shape
    const hypers = [null, 'cell24', 'cell16', 'cliffordTorus', 'cell5', 'tesseract'].map(k => k && polytope(shapes4[k]()));
    const UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();

    // ---- depth field: drifting particles that stretch into warp streaks while you scroll ----
    const dotTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    })();
    const N = innerWidth < 768 ? 160 : 340;
    const dPos = new Float32Array(N * 3), dCol = new Float32Array(N * 3);
    const sPos = new Float32Array(N * 6), sCol = new Float32Array(N * 6);
    const palette = ['#2563eb', '#38bdf8', '#94a3b8'].map(c => new THREE.Color(c));
    for (let i = 0; i < N; i++) {
        dPos.set([(Math.random() - .5) * 30, (Math.random() - .5) * 26 - 4, -14 + Math.random() * 16], i * 3);
        const c = palette[i % 3].toArray();
        dCol.set(c, i * 3); sCol.set([...c, ...c], i * 6);
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ size: .15, map: dotTex, vertexColors: true, transparent: true, opacity: .6, depthWrite: false }));
    const streaks = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
    const field = new THREE.Group(); field.add(dust, streaks); scene.add(field);
    let warp = 0;

    // =========== Environment: one tech-themed layer per section ===========
    // Each layer has a weight per section (hero, skills, projects, about, experience, contact);
    // the weights blend as you scroll, so the world changes smoothly with no hard cuts.
    const mobile = innerWidth < 768;
    scene.fog = new THREE.Fog(0xf6f9ff, 15, 36);
    const env = new THREE.Group(); scene.add(env);

    // backdrop: full-screen shader of flowing silk light, drawn behind everything (NDC z ~ far plane)
    const silk = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uT: { value: 0 }, uS: { value: 0 }, uW: { value: 0 }, uM: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2(1, 1) } },
        defines: { OCT: lowEnd ? 3 : 4 },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
        fragmentShader: `
            uniform float uT, uS, uW; uniform vec2 uM, uR; varying vec2 vUv;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
                return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
            float fbm(vec2 p){ float v = 0., a = .5; for (int k = 0; k < OCT; k++){ v += a * n(p); p = p * 2.03 + 1.7; a *= .5; } return v; }
            void main(){
                float asp = uR.x / uR.y;
                vec2 p = (vUv - .5) * vec2(asp, 1.), m = vec2(uM.x * asp, -uM.y);
                float t = uT * .05;
                p.y += uS * .45;                                   // each section reads a different part of the field
                p += (p - m) * .12 * exp(-4. * dot(p - m, p - m)); // cursor gently lenses the flow
                vec2 q = vec2(fbm(p * 1.5 + t), fbm(p * 1.5 - t + 3.1));
                vec2 r = vec2(fbm(p * 1.7 + q * 1.9 + vec2(1.7, 9.2) + t * 1.3), fbm(p * 1.7 + q * 1.9 + vec2(8.3, 2.8) - t));
                float f = fbm(p * 1.3 + r * 2.3);
                float bands = pow(abs(sin(f * 16. + uT * .35)), 14.) * (.6 + uW * 1.6);  // thin silk threads, flare while scrolling
                vec3 col = mix(vec3(.145, .388, .922), vec3(.22, .741, .973), .5 + .5 * sin(uS * 1.3 + f * 4.));
                col = mix(col, vec3(.063, .165, .337), smoothstep(.55, .95, r.x) * .5);
                float glow = exp(-6. * dot(p - m, p - m));
                float a = clamp(f * f * .28 + bands * .26 + glow * .1, 0., .42);
                gl_FragColor = vec4(col, a);
            }`
    }));
    silk.frustumCulled = false; silk.renderOrder = -1;
    // Phones: this per-pixel noise shader is the single biggest GPU cost. The field is soft, so it is drawn
    // into a buffer at 3/4 of the CSS resolution (every other frame) and stretched to the screen: same look,
    // a fraction of the pixels. Desktops draw it directly as before.
    const SILK_SCALE = .75;
    let silkRT = null, silkScene = null, silkCam = null, silkTick = 0;
    if (phone) {
        silkRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
        silk.material.blending = THREE.NoBlending;   // store colour + alpha as-is; the blit below blends it like before
        silkScene = new THREE.Scene(); silkScene.add(silk); silkCam = new THREE.Camera();
        const blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false,
            uniforms: { map: { value: silkRT.texture } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }',
            fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }'
        }));
        blit.frustumCulled = false; blit.renderOrder = -1; scene.add(blit);
    } else scene.add(silk);
    // home: orbits + glass + code · skills: neural network · projects: circuit grid · about: data waves + code · experience: git graph · contact: signal + binary
    const W = { halo: [heroPhoto ? 0 : 1, .55, .55, .55, .55, .55], rings: [heroPhoto ? 0 : 1, 0, 0, 0, 0, 0], glass: [1, 0, 0, 0, 0, 0], code: [1, 0, 0, 1, 0, 0], ribbons: [0, 0, 0, 1, 0, 0], grid: [0, 0, 1, 0, 0, 0], net: [0, 1, 0, 0, 0, 0], git: [0, 0, 0, 0, 1, 0], ripple: [0, 0, 0, 0, 0, 1], shield: [0, 0, 0, 1, 0, 0], cloud: [0, 0, 0, 0, 0, 1] };
    const blueMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });

    // blue light radiating behind the current model
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => {
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        r.addColorStop(0, 'rgba(59,130,246,.42)'); r.addColorStop(.45, 'rgba(56,189,248,.16)'); r.addColorStop(1, 'rgba(56,189,248,0)');
        g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
    })(), transparent: true, depthWrite: false, fog: false }));
    env.add(halo);

    // orbital rings, each with a small satellite riding on it
    const rings = new THREE.Group(); env.add(rings);
    const ringSet = [[3.1, '#2563eb', .34, [1.2, .2, 0], .22], [4.2, '#38bdf8', .3, [1.35, -.35, .4], -.15], [5.4, '#1d4ed8', .18, [1.05, .5, -.3], .09]].map(([rad, c, o, rot, spd]) => {
        const g = new THREE.Group(); g.rotation.set(...rot);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, .014, 6, 160), blueMat(c, o));
        const sat = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), blueMat(c, Math.min(1, o * 2.6)));
        g.add(ring, sat); rings.add(g);
        return { g, ring, sat, rad, spd, o };
    });

    // floating glass shapes, kept to the left and right edges so the centre stays clear for text
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: .08, metalness: .25, transparent: true, opacity: .32, depthWrite: false, flatShading: true });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: .55 });
    const geos = [new THREE.IcosahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0), new THREE.TorusGeometry(.8, .28, 6, 14), new THREE.TetrahedronGeometry(1, 0), new THREE.DodecahedronGeometry(.9, 0)];
    // [x, y] as viewport fractions, z depth, size
    const spots = [[.07, .3, -3, .75], [.16, .78, -6, 1.1], [.04, .58, -9, 1.4], [.93, .26, -4, .9], [.86, .72, -2, .55], [.96, .52, -8, 1.3], [.24, .14, -11, 1.2], [.76, .9, -10, 1.3]].slice(0, mobile ? 4 : 8);
    const glass = spots.map(([fx, fy, z, sz], k) => {
        const geo = geos[k % geos.length], m = new THREE.Mesh(geo, glassMat);
        m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
        m.scale.setScalar(sz * (mobile ? .6 : 1)); env.add(m);
        // phones: text fills the lower half, so keep the shapes in the top part
        return { m, fx, fy: mobile ? fy * .45 : fy, z, k };
    });

    // flowing ribbons: bands of wavy lines across the lower part of the screen
    const RIB_L = mobile ? 12 : 22, RIB_P = 90;
    const ribbons = [[mobile ? -4.6 : -2.6, -5, '#2563eb', 0], [mobile ? -4.2 : -1.4, -8, '#38bdf8', 2.1]].map(([y, z, c, ph]) => {
        const pos = new Float32Array(RIB_L * RIB_P * 6);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false });
        const l = new THREE.LineSegments(geo, mat); env.add(l);
        return { l, pos, geo, mat, y, z, ph };
    });

    // perspective circuit grid: a floor plus a back wall, with data packets running along the lines
    const G = 22, GS = 1.6, circuit = new THREE.Group(); env.add(circuit);
    const gridMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0, depthWrite: false });
    const gridSeg = (w, d) => {
        const pts = [];
        for (let k = -w; k <= w; k++) pts.push(k * GS, 0, -d * GS, k * GS, 0, d * GS);
        for (let k = -d; k <= d; k++) pts.push(-w * GS, 0, k * GS, w * GS, 0, k * GS);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        return new THREE.LineSegments(g, gridMat);
    };
    const floor = gridSeg(G, 12); floor.position.set(0, -4.4, -8); circuit.add(floor);
    const wall = gridSeg(G, 6); wall.rotation.x = Math.PI / 2; wall.position.set(0, 3, -16); circuit.add(wall);
    // packets travel along floor lines, either across (x) or towards you (z)
    const PK = mobile ? 18 : 40, pkP = new Float32Array(PK * 3), pk = [];
    for (let k = 0; k < PK; k++) pk.push({ axis: k % 2, lane: Math.round((Math.random() - .5) * 2 * (k % 2 ? 10 : 12)) * GS, t: Math.random(), v: .06 + Math.random() * .1 });
    const pkGeo = new THREE.BufferGeometry(); pkGeo.setAttribute('position', new THREE.BufferAttribute(pkP, 3));
    const packets = new THREE.Points(pkGeo, new THREE.PointsMaterial({ size: .55, map: dotTex, color: 0x0ea5e9, transparent: true, opacity: 0, depthWrite: false }));
    packets.position.copy(floor.position); circuit.add(packets);

    // neural network: layers of neurons, signals propagate forward through the weights
    const layerSizes = mobile ? [3, 5, 5, 3] : [5, 8, 9, 8, 4];
    const neurons = [];
    layerSizes.forEach((n, li) => { for (let k = 0; k < n; k++) neurons.push({ li, x: (li / (layerSizes.length - 1) - .5) * (mobile ? 9 : 19), y: (k / Math.max(1, n - 1) - .5) * (n > 1 ? (mobile ? 5 : 7) : 0), z: Math.sin(k * 1.7 + li) * 1.2 }); });
    const byLayer = layerSizes.map((_, li) => neurons.filter(n => n.li === li));
    const synapses = [];
    byLayer.forEach((L, li) => { if (byLayer[li + 1]) L.forEach(a => byLayer[li + 1].forEach(b => synapses.push([a, b]))); });
    const nn = new THREE.Group(); nn.position.z = -6; env.add(nn);
    const synGeo = new THREE.BufferGeometry(); synGeo.setAttribute('position', new THREE.Float32BufferAttribute(synapses.flatMap(([a, b]) => [a.x, a.y, a.z, b.x, b.y, b.z]), 3));
    const synMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, fog: false, transparent: true, opacity: 0, depthWrite: false });
    nn.add(new THREE.LineSegments(synGeo, synMat));
    const neuGeo = new THREE.BufferGeometry(); neuGeo.setAttribute('position', new THREE.Float32BufferAttribute(neurons.flatMap(n => [n.x, n.y, n.z]), 3));
    const neuMat = new THREE.PointsMaterial({ size: .95, map: dotTex, color: 0x2563eb, fog: false, transparent: true, opacity: 0, depthWrite: false });
    nn.add(new THREE.Points(neuGeo, neuMat));
    const SIG = mobile ? 14 : 34, sigP = new Float32Array(SIG * 3);
    const pickSyn = li => { const opts = synapses.filter(([a]) => a.li === li); return opts[Math.floor(Math.random() * opts.length)]; };
    const signals = Array.from({ length: SIG }, () => ({ s: pickSyn(Math.floor(Math.random() * (layerSizes.length - 1))), t: Math.random(), v: .5 + Math.random() * .6 }));
    const sigGeo = new THREE.BufferGeometry(); sigGeo.setAttribute('position', new THREE.BufferAttribute(sigP, 3));
    const sigMat = new THREE.PointsMaterial({ size: .85, map: dotTex, color: 0x0ea5e9, fog: false, transparent: true, opacity: 0, depthWrite: false });
    nn.add(new THREE.Points(sigGeo, sigMat));

    // git commit graph: main + two feature branches that fork and merge, scrolling upward like history
    const gitTile = 6, gitSeg = [], gitDots = [], gitCol = [];
    const bez = (x0, y0, x1, y1) => { for (let k = 0; k < 10; k++) { const a = k / 10, b = (k + 1) / 10, e = t => t * t * (3 - 2 * t); gitSeg.push(x0 + (x1 - x0) * e(a), y0 + (y1 - y0) * a, 0, x0 + (x1 - x0) * e(b), y0 + (y1 - y0) * b, 0); } };
    const line = (x, y0, y1) => gitSeg.push(x, y0, 0, x, y1, 0);
    const commit = (x, y, c) => { gitDots.push(x, y, 0); gitCol.push(...new THREE.Color(c).toArray()); };
    line(0, 0, gitTile); [.5, 1.5, 2.5, 3.5, 4.5, 5.5].forEach(y => commit(0, y, '#1d4ed8'));
    bez(0, .8, 1.4, 1.6); line(1.4, 1.6, 3.8); bez(1.4, 3.8, 0, 4.6); [2, 2.8, 3.5].forEach(y => commit(1.4, y, '#0ea5e9'));
    bez(0, 2.9, -1.4, 3.6); line(-1.4, 3.6, gitTile); line(-1.4, 0, .3); bez(-1.4, .3, 0, 1); [4.2, 5, 5.8].forEach(y => commit(-1.4, y, '#3b82f6'));
    const git = new THREE.Group(); env.add(git);
    const gitLineMat = new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0, depthWrite: false });
    const gitDotMat = new THREE.PointsMaterial({ size: .55, map: dotTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
    const gsGeo = new THREE.BufferGeometry(); gsGeo.setAttribute('position', new THREE.Float32BufferAttribute(gitSeg, 3));
    const gdGeo = new THREE.BufferGeometry(); gdGeo.setAttribute('position', new THREE.Float32BufferAttribute(gitDots, 3)); gdGeo.setAttribute('color', new THREE.Float32BufferAttribute(gitCol, 3));
    const gitScroll = new THREE.Group(); git.add(gitScroll);
    [-2, -1, 0, 1].forEach(k => { const t = new THREE.Group(); t.position.y = k * gitTile; t.add(new THREE.LineSegments(gsGeo, gitLineMat), new THREE.Points(gdGeo, gitDotMat)); gitScroll.add(t); });

    // floating code symbols (home + about) and rising binary (contact), drawn as text sprites
    const textTex = {};
    const tex = s => textTex[s] ||= (() => {
        const c = document.createElement('canvas'); c.width = 256; c.height = 128;
        const g = c.getContext('2d'); g.font = '600 64px "Geist Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#2563eb'; g.fillText(s, 128, 66);
        const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
    })();
    const mkSprite = s => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(s), transparent: true, opacity: 0, depthWrite: false })); env.add(sp); return sp; };
    const CODE = ['</>', '{ }', '=>', '( )', '[ ]', '&&', 'AI', 'API', 'SQL', 'npm', 'git', 'fn()', '===', '#', 'JS', '<div>', 'async', '01'];
    // side columns only, so the centre stays clean for text
    const codeTokens = CODE.slice(0, mobile ? 8 : 18).map((s, k) => ({ sp: mkSprite(s), fx: k % 2 ? .76 + Math.random() * .2 : .04 + Math.random() * .2, fy: Math.random(), z: -2 - Math.random() * 9, v: .015 + Math.random() * .02, sz: .9 + Math.random() * .7 }));
    const BIN = mobile ? 20 : 44;
    const bits = Array.from({ length: BIN }, (_, k) => ({ sp: mkSprite(k % 2 ? '1' : '0'), x: (Math.random() - .5) * 26, y: (Math.random() - .5) * 12, z: -1 - Math.random() * 9, v: .2 + Math.random() * .35 }));

    // contact: signal ripples spreading out from the model
    const ripples = [0, 1, 2, 3, 4].map(() => {
        const m = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 96), new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
        m.rotation.x = -Math.PI / 2 + .25; env.add(m); return m;
    });

    // about: security shield, hex shells around the model, protection pulses expanding, a scan beam sweeping
    const hexGeo = new THREE.BufferGeometry();
    hexGeo.setAttribute('position', new THREE.Float32BufferAttribute([...Array(6)].flatMap((_, k) => [k, k + 1].flatMap(j => { const a = j / 6 * Math.PI * 2 + Math.PI / 6; return [Math.cos(a), Math.sin(a), 0]; })), 3));
    const shield = new THREE.Group(); env.add(shield);
    const shieldMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0, depthWrite: false });
    const shells = [2.6, 3.1].map(r => { const l = new THREE.LineSegments(hexGeo, shieldMat); l.scale.setScalar(r); shield.add(l); return l; });
    const pulses = [0, 1, 2].map(() => { const l = new THREE.LineSegments(hexGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, depthWrite: false })); shield.add(l); return l; });
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(5.4, .04), blueMat(0x38bdf8, 0)); shield.add(scan);

    // contact: cloud storage, database stacks at the edges, packets uploading to / downloading from the model
    const dbMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: .2, metalness: .2, transparent: true, opacity: 0, depthWrite: false });
    const dbs = [[.9, .72, -4], [.08, .8, -6], [.95, .28, -8]].slice(0, mobile ? 1 : 3).map(([fx, fy, z], k) => {
        const g = new THREE.Group();
        for (let d = 0; d < 3; d++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .32, 24), dbMat); c.position.y = d * .4; g.add(c); }
        env.add(g); return { g, fx, fy: mobile ? fy * .45 : fy, z, k };
    });
    const UPN = mobile ? 12 : 30, upP = new Float32Array(UPN * 3);
    const ups = Array.from({ length: UPN }, (_, k) => ({ db: k % dbs.length, t: Math.random(), v: .2 + Math.random() * .3 }));
    const upGeo = new THREE.BufferGeometry(); upGeo.setAttribute('position', new THREE.BufferAttribute(upP, 3));
    const upPts = new THREE.Points(upGeo, new THREE.PointsMaterial({ size: .35, map: dotTex, color: 0x2563eb, transparent: true, opacity: 0, depthWrite: false })); env.add(upPts);

    function updateEnv(i0, i1, f, px, py, ps, dt) {
        const w = k => lerp(W[k][i0], W[k][i1], f);
        const halfH = z => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
        // halo + rings follow the model, with a slower parallax than the model itself
        const wr = w('rings');
        halo.position.set(px - pmx * .3, py - pmy * .2, -4);
        halo.scale.setScalar((mobile ? 7 : 10.5) * ps * (1 + Math.sin(T * .8) * .04));
        halo.material.opacity = w('halo');
        rings.visible = wr > .01;
        if (rings.visible) {
            rings.position.set(px - pmx * .5, py - pmy * .3, -2.5);
            rings.scale.setScalar(ps * (mobile ? .55 : 1) * (.85 + wr * .15));
            ringSet.forEach((R, k) => {
                R.g.rotation.z = T * R.spd + k;
                R.g.rotation.x += Math.sin(T * .3 + k) * .0006;
                const a = T * (.5 + k * .17) * (k % 2 ? -1 : 1);
                R.sat.position.set(Math.cos(a) * R.rad, Math.sin(a) * R.rad, 0);
                R.ring.material.opacity = R.o * wr; R.sat.material.opacity = Math.min(1, R.o * 2.6) * wr;
            });
        }
        // glass: float, spin, deeper ones drift less with the mouse
        const wg = w('glass');
        glassMat.opacity = .32 * wg; edgeMat.opacity = .55 * wg;
        glass.forEach(({ m, fx, fy, z, k }) => {
            m.visible = wg > .01;
            if (!m.visible) return;
            const hh = halfH(z), depth = 1 - (-z) / 14;
            m.position.set((fx - .5) * 2 * hh * camera.aspect - pmx * 2.2 * depth, (.5 - fy) * 2 * hh + Math.sin(T * .6 + k * 1.7) * .35 + pmy * 1.4 * depth - sSm * .6, z);
            m.rotation.set(T * .15 + k, T * .22 * (k % 2 ? 1 : -1) + k * .7, 0);
        });
        // code symbols drift upward along the side columns
        const wc = w('code');
        codeTokens.forEach(t => {
            t.sp.visible = wc > .01;
            if (!t.sp.visible) return;
            t.fy = (t.fy - t.v * dt + 1) % 1;
            const hh = halfH(t.z), depth = 1 - (-t.z) / 14;
            const edge = Math.min(t.fy, 1 - t.fy) * 6;
            t.sp.position.set((t.fx - .5) * 2 * hh * camera.aspect - pmx * 2 * depth, (.5 - (mobile ? t.fy * .5 : t.fy)) * 2 * hh + pmy * depth, t.z);
            t.sp.scale.set(t.sz * 1.6, t.sz * .8, 1);
            t.sp.material.opacity = Math.min(1, edge) * (.35 + depth * .5) * wc;
        });
        // ribbons: two sine waves interfere, each line slightly phase-shifted so the band twists
        const wb = w('ribbons');
        ribbons.forEach(R => {
            R.l.visible = wb > .01;
            if (!R.l.visible) return;
            R.mat.opacity = .32 * wb;
            const span = halfH(R.z) * camera.aspect * 2.4;
            let n = 0;
            for (let li = 0; li < RIB_L; li++) {
                const off = li / RIB_L;
                let prevX = 0, prevY = 0;
                for (let pi = 0; pi < RIB_P; pi++) {
                    const u = pi / (RIB_P - 1), x = (u - .5) * span;
                    const y = R.y + Math.sin(u * 5 + T * .55 + R.ph + off * 1.6) * .7 + Math.sin(u * 11 - T * .35 + off * 3) * .18 + off * .9 * Math.sin(u * 3 + T * .2);
                    if (pi) { R.pos.set([prevX, prevY, R.z, x, y, R.z], n); n += 6; }
                    prevX = x; prevY = y;
                }
            }
            R.geo.setDrawRange(0, n / 3);
            R.geo.attributes.position.needsUpdate = true;
            R.l.position.x = -pmx * .8;
        });
        // circuit: grid glides towards you, packets race along its lines
        const wgr = w('grid');
        circuit.visible = wgr > .01;
        if (circuit.visible) {
            gridMat.opacity = .5 * wgr;
            packets.material.opacity = wgr;
            floor.position.z = -8 + (T * .9) % GS;
            circuit.rotation.y = pmx * .08;
            circuit.position.y = pmy * .4;
            pk.forEach((p, k) => {
                p.t = (p.t + p.v * dt) % 1;
                const along = (p.t - .5) * 2 * (p.axis ? 12 : G) * GS;
                pkP.set(p.axis ? [p.lane, .05, along] : [along, .05, p.lane], k * 3);
            });
            pkGeo.attributes.position.needsUpdate = true;
            packets.position.z = floor.position.z;
        }
        // neural network: signals move along synapses, then hop to a synapse in the next layer
        const wn = w('net');
        nn.visible = wn > .01;
        if (nn.visible) {
            synMat.opacity = .35 * wn; neuMat.opacity = .85 * wn; sigMat.opacity = wn;
            signals.forEach((g, k) => {
                g.t += g.v * dt;
                if (g.t >= 1) { g.t = 0; const next = g.s[1].li; g.s = pickSyn(next < layerSizes.length - 1 ? next : 0); }
                const [a, b] = g.s;
                sigP.set([a.x + (b.x - a.x) * g.t, a.y + (b.y - a.y) * g.t, a.z + (b.z - a.z) * g.t], k * 3);
            });
            sigGeo.attributes.position.needsUpdate = true;
            nn.rotation.y = Math.sin(T * .2) * .25 + pmx * .4;
            nn.rotation.x = pmy * .2;
        }
        // git graph: history scrolls upward behind the experience model
        const wgt = w('git');
        git.visible = wgt > .01;
        if (git.visible) {
            gitLineMat.opacity = .55 * wgt; gitDotMat.opacity = wgt;
            gitScroll.position.y = (T * .45) % gitTile;
            git.position.set(px - pmx * .6, py - pmy * .4, -3.5);
            git.rotation.set(pmy * .15, Math.sin(T * .3) * .35 + pmx * .5, 0);
            git.scale.setScalar(ps * (mobile ? .7 : 1.1));
        }
        // contact: ripples broadcast from the model, binary rises around it
        const wp = w('ripple');
        ripples.forEach((m, k) => {
            m.visible = wp > .01;
            if (!m.visible) return;
            const ph = (T * .22 + k / ripples.length) % 1;
            m.scale.setScalar((.6 + ph * 7) * ps * (mobile ? .6 : 1));
            m.material.opacity = (1 - ph) * .5 * wp;
            m.position.set(px - pmx * .4, py - 1.3 * ps, -1.5);
        });
        bits.forEach(b => {
            b.sp.visible = wp > .01;
            if (!b.sp.visible) return;
            b.y += b.v * dt;
            if (b.y > 6) b.y -= 12;
            b.sp.position.set(b.x - pmx * 1.6, b.y, b.z);
            b.sp.scale.set(.9, .45, 1);
            b.sp.material.opacity = Math.min(1, (6 - Math.abs(b.y)) / 2) * .6 * wp;
        });
        // shield: shells turn, pulses expand outward, scan beam sweeps up and down
        const ws = w('shield');
        shield.visible = ws > .01;
        if (shield.visible) {
            shieldMat.opacity = .5 * ws;
            shield.position.set(px - pmx * .5, py - pmy * .3, -2.5);
            shield.scale.setScalar(ps * (mobile ? .6 : 1));
            shield.rotation.set(pmy * .2, Math.sin(T * .4) * .3 + pmx * .4, 0);
            shells[1].rotation.z = T * .1;
            pulses.forEach((l, k) => { const ph = (T * .35 + k / 3) % 1; l.scale.setScalar(2.6 + ph * 3); l.material.opacity = (1 - ph) * .45 * ws; });
            scan.position.y = Math.sin(T * .9) * 2.4;
            scan.material.opacity = .5 * ws;
        }
        // cloud: databases spin at the edges, even packets upload to the model, odd ones download
        const wcl = w('cloud');
        dbMat.opacity = .6 * wcl;
        upPts.visible = wcl > .01;
        dbs.forEach(({ g, fx, fy, z, k }) => {
            g.visible = upPts.visible;
            if (!g.visible) return;
            const hh = halfH(z), depth = 1 - (-z) / 14;
            g.position.set((fx - .5) * 2 * hh * camera.aspect - pmx * 2 * depth, (.5 - fy) * 2 * hh + Math.sin(T * .5 + k * 2) * .3, z);
            g.rotation.set(.25, T * .3 + k, 0);
        });
        if (upPts.visible) {
            upPts.material.opacity = wcl;
            ups.forEach((u, k) => {
                u.t = (u.t + u.v * dt) % 1;
                const t = k % 2 ? 1 - u.t : u.t, a = dbs[u.db].g.position;
                upP.set([a.x + (px - a.x) * t, a.y + (py - a.y) * t + Math.sin(t * Math.PI) * 1.2, a.z + (-1.5 - a.z) * t], k * 3);
            });
            upGeo.attributes.position.needsUpdate = true;
        }
        // key light follows the cursor
        sun.position.set(5 + pmx * 10, 9 - pmy * 8, 7);
    }

    // Where each section's model sits, as fractions of the viewport
    // Approximate rendered height of each model (world units at scale 1)
    const modelH = [2.6, 3.75, 3.1, 3.45, 3.25, 3.6];
    // ...and width, including what moves around it (cubes, plane), so nothing leaves a narrow screen
    const modelW = [4.4, 3.6, 4.2, 2.4, 3.9, 4.2];
    // Layout position, ignoring transforms: cards are tilted and shifted while their section is off screen
    const layoutTop = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
    const anchors = () => {
        const low = innerHeight <= 500 && innerWidth > innerHeight; // phone held sideways
        if (low) return [{ x: .24, y: .56, s: .85 }, { x: .17, y: .58, s: .8 }, { x: .84, y: .58, s: .8 }, { x: .17, y: .58, s: .8 }, { x: .84, y: .58, s: .8 }, { x: .17, y: .58, s: .7 }];
        const upright = innerWidth < 1024 && innerHeight > innerWidth; // tablets: stacked like phones, see globals.css
        if (innerWidth >= 768 && !upright)
            return [{ x: .5, y: .33, s: 1 }, { x: .19, y: .53, s: 1 }, { x: .82, y: .52, s: 1 }, { x: .19, y: .53, s: 1 }, { x: .82, y: .53, s: 1 }, { x: .2, y: .52, s: 1 }];
        // Phones: fit each model into the free space between the title and that section's content
        return sections.map((sec, i) => {
            const first = sec.querySelector('.content > *, .hero-text');
            const top = i === 0 ? 80 : i === 2 ? 116 : 122; // below the top bar / the section title
            const bottom = layoutTop(first) - layoutTop(sec) - [14, 16, -6, 16, 16, 16][i]; // Projects: its base may tuck in behind the card
            const frac = Math.max(.08, (bottom - top) / vh);
            const fit = Math.min(frac * 8.83 / modelH[i], 8.83 * vw / vh * .97 / modelW[i]) / sizes[i];
            return { x: .5, y: (top + bottom) / 2 / vh, s: clamp(fit, .2, 1.3) };
        });
    };
    let A, dirty = true;
    await breathe(); // (before any listener below is registered: none of them can run mid-setup)

    let vw = 0, vh = 0;
    function resize() {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
        if (w === vw && h === vh) return;
        vw = w; vh = h;
        renderer.setSize(vw, vh, false);
        if (silkRT) silkRT.setSize(Math.max(1, Math.round(vw * SILK_SCALE)), Math.max(1, Math.round(vh * SILK_SCALE)));
        camera.aspect = vw / vh;
        camera.updateProjectionMatrix();
        A = anchors(); dirty = true;
    }
    addEventListener('resize', resize);
    resize();
    // layout can still shift after load (fonts, images): re-measure the anchors without resizing the canvas
    const remeasure = () => { A = anchors(); dirty = true; };
    setTimeout(remeasure, 400);
    if (document.fonts) document.fonts.ready.then(remeasure);

    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const toWorld = a => ({ x: (a.x - .5) * viewH * camera.aspect, y: (.5 - a.y) * viewH });
    const lerp = (a, b, t) => a + (b - a) * t;

    let mx = 0, my = 0, pmx = 0, pmy = 0;
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

    let sSm = 0, last = performance.now(), T = 0, screenClock = 0;
    const t0 = performance.now();

    // Quality stays at full unless a device really can't keep up (under ~28 fps for
    // 1.5s+): then the marquee blur goes first, and resolution steps down after that.
    let pixelRatio = maxRatio, slowRuns = 0, sampled = 0, sampleMs = 0, minFrameMs = weak ? 31 : 0;
    function watchFrameRate(ms, now) {
        if (ms > 250 || now - t0 < 2500) return;
        sampleMs += ms;
        if (++sampled < 45) return;
        const avg = sampleMs / sampled;
        sampled = sampleMs = 0;
        slowRuns = avg > (minFrameMs ? 50 : 36) ? slowRuns + 1 : 0;
        if (slowRuns < 2) return;
        slowRuns = 0;
        // step down one notch at a time: glass blur, then 30 fps, then resolution (never below 1x)
        if (!document.documentElement.classList.contains('lowfx')) document.documentElement.classList.add('lowfx');
        else if (!minFrameMs) minFrameMs = 31;
        else if (pixelRatio > 1) renderer.setPixelRatio(pixelRatio = Math.max(1, pixelRatio - .25));
    }
    const pathPt = new THREE.Vector3(), aheadPt = new THREE.Vector3();
    const planePath = (tt, v) => v.set(Math.sin(tt) * (mobile ? 1.25 : 1.9), Math.sin(tt * 2) * .5 + .1, Math.cos(tt) * .45 - .3);

    function frame(now) {
        requestAnimationFrame(frame);
        if (document.hidden) return;
        // weak devices (or ones that fell behind) run at 30 fps; phones that keep up stay smooth with the scroll
        if (minFrameMs && now - last < minFrameMs) return;
        watchFrameRate(now - last, now);
        const frameS = (now - last) / 1000, dt = Math.min(.05, frameS); last = now;
        if (!reduce) T += dt;
        const s = scrollPos / pageH; // cached by the scroll handler: no layout read in the render loop
        // reduced motion: nothing moves on its own, so only redraw when scroll, cursor or size changes
        if (reduce && !dirty && s === sSm && Math.abs(mx - pmx) + Math.abs(my - pmy) < 1e-3) return;
        dirty = false;
        sSm = reduce ? s : sSm + (s - sSm) * (1 - Math.exp(-13 * Math.min(.25, frameS)));
        pmx += (mx - pmx) * .05; pmy += (my - pmy) * .05;

        const i0 = Math.floor(clamp(sSm, 0, models.length - 1)), i1 = Math.min(models.length - 1, i0 + 1);
        const f = smooth(clamp(sSm - i0));
        const a = toWorld(A[i0]), b = toWorld(A[i1]);
        const px = lerp(a.x, b.x, f), py = lerp(a.y, b.y, f), ps = lerp(A[i0].s, A[i1].s, f);

        holders.forEach((h, i) => {
            const w = clamp(1 - Math.abs(sSm - i) * 1.35);
            h.visible = w > .002;
            if (!h.visible) return;
            const e = smooth(w);
            h.scale.setScalar(sizes[i] * ps * e * (viewH / 8.83));
            h.position.set(px, py, 0);
            const m = models[i], bs = m.userData.base;
            m.rotation.y = bs.ry + (1 - e) * 1.8 * (i % 2 ? -1 : 1) + Math.sin(T * .35 + i) * .18 + pmx * .5;
            m.rotation.x = bs.rx + pmy * .18;
        });

        // per-model life
        const L = models[0].userData;
        const open = reduce ? 1 : smooth(clamp(((now - t0) / 1000 - .5) / 1.4));
        const wHero = clamp(1 - Math.abs(sSm) * 1.35);
        if (L.hinge) L.hinge.rotation.x = lerp(Math.PI / 2 - .02, -.24, open * smooth(wHero));

        if (holders[1].visible) {
            const R = models[1].userData;
            R.leds.forEach((l, k) => l.visible = reduce || Math.sin(T * (3 + k % 5) + k * 1.7) > -.6);
            R.pk.forEach((p, k) => { const ang = T * .9 + k * 2.1; p.position.set(Math.cos(ang) * 1.6, 1.8 + Math.sin(T * 1.3 + k) * .9, Math.sin(ang) * 1.2); p.rotation.set(T + k, T * .7, 0); });
        }

        if (holders[2].visible) models[2].userData.animate(T);

        models[4].userData.leaves.rotation.y = T * .4;

        const V = models[3].userData;
        const waving = activeIdx === 3 ? (Math.sin(T * .8) > .2 ? 1 : 0) : 0;
        V.arms[1].rotation.z = lerp(V.arms[1].rotation.z, waving ? 2.6 + Math.sin(T * 9) * .3 : .05, .08);
        V.arms[0].rotation.z = -.05 + Math.sin(T * 1.2) * .04;
        V.head.rotation.y = Math.sin(T * .6) * .25;
        models[3].position.y = V.base.y + Math.abs(Math.sin(T * 1.6)) * .04;
        // blink every few seconds
        V.eyes.forEach(e => e.scale.y = e.scale.x * (reduce || (T % 3.6) > .12 ? 1 : .1));

        const P = models[5].userData;
        if (holders[5].visible) {
            const tp = T * .7;
            P.pivot.position.copy(planePath(tp, pathPt)); P.pivot.lookAt(planePath(tp + .05, aheadPt));
            P.pivot.rotateZ(-Math.cos(tp) * .5);
            P.trail.forEach((d, k) => { planePath(tp - (k + 1) * .07, d.position); d.material.opacity = .5 * (1 - k / P.trail.length); });
        }
        P.clouds.forEach((c, k) => c.position.x += Math.sin(T * .3 + k) * .002);

        // 4D shapes: rotate in the XW and ZW planes (scrolling turns them through the 4th axis), then project w into 3D
        const aw = T * .45 + sSm * 1.4, bw = T * .3 + sSm * .9;
        const ca = Math.cos(aw), sa = Math.sin(aw), cb = Math.cos(bw), sb = Math.sin(bw);
        hypers.forEach((h, i) => {
            if (!h) return;
            const w = clamp(1 - Math.abs(sSm - i) * 1.35);
            h.g.visible = w > .002;
            if (!h.g.visible) return;
            const e = smooth(w);
            const p3 = h.p3;
            h.verts.forEach(([x, y, z, w0], n) => {
                const x1 = x * ca - w0 * sa, w1 = x * sa + w0 * ca;
                const z1 = z * cb - w1 * sb, w2 = z * sb + w1 * cb;
                const k = 3.2 / (3.2 - w2);
                p3[n].set(x1 * k, y * k, z1 * k).w4 = w2;
            });
            h.rods.forEach((m, k) => {
                const [a, b] = h.edges[k];
                m.material = h.mats[p3[a].w4 + p3[b].w4 > 0 ? 0 : 1];
                m.position.addVectors(p3[a], p3[b]).multiplyScalar(.5);
                dir.subVectors(p3[b], p3[a]);
                const len = dir.length();
                m.scale.set(1, len, 1);
                m.quaternion.setFromUnitVectors(UP, dir.divideScalar(len));
            });
            h.joints.forEach((j, k) => { j.position.copy(p3[k]); j.material = h.mats[p3[k].w4 > 0 ? 0 : 1]; });
            h.g.scale.setScalar(ps * e * (viewH / 8.83));
            h.g.position.set(px, py, -3);
            h.g.rotation.set(.4 + pmy * .4, T * .12 + pmx * .8 + (1 - e) * 2.2 * (i % 2 ? 1 : -1), 0);
            h.mats.forEach(m => m.opacity = (mobile ? .26 : .45) * e); // quieter behind the model on phones
        });

        // warp: particles rush towards the camera and stretch into streaks while scrolling
        warp += (clamp(Math.abs(s - sSm) * 4.5) - warp) * Math.min(1, dt * 6);
        const speed = dt * (.25 + warp * 26), tail = .05 + warp * 5;
        const drawStreaks = warp > .002;
        for (let k = 0; k < N; k++) {
            let z = dPos[k * 3 + 2] + (reduce ? 0 : speed);
            if (z > 2) z -= 16;
            dPos[k * 3 + 2] = z;
            if (drawStreaks) {
                const a = k * 6, x = dPos[k * 3], y = dPos[k * 3 + 1];
                sPos[a] = sPos[a + 3] = x; sPos[a + 1] = sPos[a + 4] = y;
                sPos[a + 2] = z; sPos[a + 5] = z - tail;
            }
        }
        dGeo.attributes.position.needsUpdate = true;
        streaks.visible = drawStreaks;
        if (drawStreaks) sGeo.attributes.position.needsUpdate = true;
        streaks.material.opacity = warp * .7;
        field.position.set(-pmx * 1.4, sSm * 1.6 + pmy * .8, 0);
        field.rotation.y = Math.sin(T * .05) * .12;
        camera.rotation.z = (s - sSm) * .12;

        const su = silk.material.uniforms;
        su.uT.value = T; su.uS.value = sSm; su.uW.value = warp; su.uM.value.set(pmx, pmy); su.uR.value.set(vw, vh);
        updateEnv(i0, i1, f, px, py, ps, dt);
        screenClock += dt;
        if (screenClock > .08) { screenClock = 0; if (holders[0].visible || holders[4].visible) drawScreen(T); }
        if (silkRT && ((silkTick ^= 1) || reduce)) { renderer.setRenderTarget(silkRT); renderer.render(silkScene, silkCam); renderer.setRenderTarget(null); }
        renderer.render(scene, camera);
        if (!shown) { shown = true; host.classList.add('on'); } // fades the canvas in (see #scene in the CSS)
    }
    // Compile every shader before the first frame, so neither the first frame nor the first scroll to a new
    // section stalls. One part of the scene per task: compiling it all at once blocked the page for 370 ms+.
    // (compile() builds programs for every material it finds, visible or not, with the scene's lights and fog.)
    let shown = false;
    const lights = scene.children.filter(o => o.isLight), all = scene.children;
    const pieces = all.filter(o => !o.isLight).flatMap(o => o.isGroup && o.children.length > 1 ? o.children : [o]);
    for (const piece of pieces) {
        scene.children = [...lights, piece];
        try { renderer.compile(scene, camera); } finally { scene.children = all; }
        await breathe();
    }
    if (silkScene) { renderer.compile(silkScene, silkCam); await breathe(); }
    requestAnimationFrame(frame);
}

// Paint the page first; load the 3D scene right after. Its canvas text needs the
// fonts, but a slow font never holds it back for long.
// Device tier for the 3D background: phones, touch tablets and weak CPUs get DPR 1, no MSAA and 30 fps
const phone = innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
const weak = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;
const lowEnd = phone || weak;
// Phones have 2-3x screens: drawing at 1x made the models look blurry. Without the silk shader the
// scene is cheap (low-poly meshes and lines), so phones get up to 2x; weak ones 1.5x.
const maxRatio = Math.min(devicePixelRatio || 1, weak ? 1.5 : phone ? 2 : innerWidth < 1440 ? 1.5 : 2);
// Text and layout come first: Three.js is fetched only after the page has loaded and gone idle.
// Data-saver and 2 GB devices keep the CSS background instead of WebGL.
// Devices with no usable GPU would draw the scene in software on the CPU (seconds of blocked main thread,
// janky scrolling): browsers flag that as a "major performance caveat" or name a software renderer
// (SwiftShader, llvmpipe...). Those devices keep the CSS background instead.
const hasGpu = () => {
    try {
        const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
        if (!gl) return false;
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch (e) { return false; }
};
const skip3d = navigator.connection?.saveData || (navigator.deviceMemory || 8) <= 2 || !hasGpu();
const whenIdle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 300));
const after = f => document.readyState === 'complete' ? whenIdle(f) : addEventListener('load', () => whenIdle(f), { once: true });
const THREE_URL = '/js/three.min.js';
if (!skip3d) {
    // Start downloading Three.js now, at the lowest priority, so it's already here when the page goes idle.
    // (prefetch, not preload: a preload would hold back the load event, and with it the scene.)
    const l = document.createElement('link');
    l.rel = 'prefetch'; l.as = 'script'; l.href = THREE_URL;
    document.head.appendChild(l);
}
if (!skip3d) after(() => {
    const script = new Promise(done => {
        const s = document.createElement('script');
        s.src = THREE_URL;
        s.onload = s.onerror = done;
        document.head.appendChild(s);
    });
    const fonts = document.fonts
        ? Promise.race([
            Promise.all([document.fonts.load('bold 64px Geist'), document.fonts.load('bold 46px "Geist Mono"')]),
            new Promise(done => setTimeout(done, 1200))
        ]).catch(() => { })
        : null;
    Promise.all([script, fonts]).then(startScene);
});
