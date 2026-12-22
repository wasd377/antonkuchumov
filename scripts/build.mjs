#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const PAPERS_DIR = path.join(DATA_DIR, "papers");

const ASCII_DASHES = "-".repeat(120);
const ASCII_PIPE_RAIL = Array.from({ length: 64 }, () => "|").join("\n");

function asciiRuleTop() {
  return `<div class="ascii-rule ascii-rule-top" aria-hidden="true"><span>,</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>.</span></div>`;
}

function asciiRuleBottom() {
  return `<div class="ascii-rule ascii-rule-bottom" aria-hidden="true"><span>\`</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>'</span></div>`;
}

function asciiRuleMid() {
  return `<div class="ascii-rule ascii-rule-mid" aria-hidden="true"><span>|</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>|</span></div>`;
}

function asciiPipeRail() {
  return `<span class="ascii-pipe-rail" aria-hidden="true">${ASCII_PIPE_RAIL}</span>`;
}

function asciiBox(innerHtml, extraClass = "") {
  const cls = extraClass ? `ascii-box ${extraClass}` : "ascii-box";
  return `<div class="${cls}">
            ${asciiRuleTop()}
            <div class="ascii-box-body">
              ${asciiPipeRail()}
              <div class="ascii-box-content">
${innerHtml}
              </div>
              ${asciiPipeRail()}
            </div>
            ${asciiRuleBottom()}
          </div>`;
}
const FAVICON_HREF =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23000000'/%3E%3Ctext x='16' y='22' text-anchor='middle' font-family='monospace' font-size='20' font-weight='bold' fill='%23ff3b1f'%3EK%3C/text%3E%3C/svg%3E";

const LOGO_DESKTOP = `  ___        _                _   __           _                                
 / _ \\      | |              | | / /          | |                               
/ /_\\ \\_ __ | |_ ___  _ __   | |/ / _   _  ___| |__  _   _ _ __ ___   _____   __
|  _  | '_ \\| __/ _ \\| '_ \\  |    \\| | | |/ __| '_ \\| | | | '_ \` _ \\ / _ \\ \\ / /
| | | | | | | || (_) | | | | | |\\  \\ |_| | (__| | | | |_| | | | | | | (_) \\ V / 
\\ | | / | | |\\  \\   /| | | | \\ | \\ /\\  , |\\   | | | |\\  , | | | | | |\\   / \\ /  `;

const LOGO_MOBILE = ` _    _            ______ 
| |  | |           |  _  \\
| |  | | __ _  ___ | | | |
| |/\\| |/ _\` |/ __|| | | |
\\  /\\  / (_| |\\__ \\| |/ / 
 \\/  \\/ \\  , ||   /|   /  `;

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\//g, "<\\/");
}

function pageRelDir(site, lang, subPath = "") {
  const prefix = site.langMeta[lang].prefix;
  const parts = [];
  if (prefix) parts.push(prefix);
  if (subPath) parts.push(subPath.replace(/^\/+|\/+$/g, ""));
  return parts.length ? `${parts.join("/")}/` : "";
}

function absUrl(site, relPath) {
  const base = site.siteUrl.replace(/\/+$/, "");
  const clean = relPath.replace(/^\/+/, "");
  return clean ? `${base}/${clean}` : `${base}/`;
}

function rootPrefixFor(relDir) {
  if (!relDir) return "";
  const depth = relDir.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean).length;
  return "../".repeat(depth);
}

function hrefTo(fromRelDir, targetRelPath) {
  const rootPrefix = rootPrefixFor(fromRelDir);
  if (!targetRelPath) return rootPrefix || "./";
  return `${rootPrefix}${targetRelPath}`;
}

function buildAuthorSameAs(site) {
  const urls = [...(site.author.sameAs || [])];
  if (site.author.orcid) {
    const orcidUrl = site.author.orcid.startsWith("http")
      ? site.author.orcid
      : `https://orcid.org/${site.author.orcid}`;
    urls.unshift(orcidUrl);
  }
  if (site.author.googleScholar) urls.push(site.author.googleScholar);
  if (site.author.researchGate) urls.push(site.author.researchGate);
  if (site.author.elibrary) urls.push(site.author.elibrary);
  return [...new Set(urls)];
}

function buildAuthorProfilesList(site) {
  const items = [];
  if (site.author.orcid) {
    const orcidUrl = site.author.orcid.startsWith("http")
      ? site.author.orcid
      : `https://orcid.org/${site.author.orcid}`;
    items.push({ label: "ORCID", url: orcidUrl });
  }
  if (site.author.googleScholar) {
    items.push({ label: "Google Scholar", url: site.author.googleScholar });
  }
  if (site.author.researchGate) {
    items.push({ label: "ResearchGate", url: site.author.researchGate });
  }
  if (site.author.elibrary) {
    items.push({ label: "eLIBRARY", url: site.author.elibrary });
  }
  return items;
}

function buildCitations(site, paper, lang) {
  const enTitle = paper.content.en.title;
  const ruTitle = paper.content.ru.title;
  const zhTitle = paper.content.zh.title;
  const doiUrl = paper.doi ? `https://doi.org/${paper.doi}` : "";
  const pageUrlEn = absUrl(site, pageRelDir(site, "en", `papers/${paper.slug}`));
  const pageUrlLang = absUrl(site, pageRelDir(site, lang, `papers/${paper.slug}`));

  const gostParts = [
    `${site.author.citationNames.ru} ${ruTitle} // ${paper.journal.ru}. ${paper.year}. № ${paper.issue}. С. ${paper.firstPage}–${paper.lastPage}.`,
  ];
  if (paper.doi) gostParts.push(`DOI: ${paper.doi}.`);
  const gost = gostParts.join(" ");

  const apaTitle = paper.titleTranslit
    ? `${paper.titleTranslit} [${enTitle}]`
    : enTitle;
  const apaLink = doiUrl || pageUrlEn;
  const apa = `${site.author.apaName} (${paper.year}). ${apaTitle}. ${paper.journal.translit} [${paper.journal.en}], (${paper.issue}), ${paper.firstPage}–${paper.lastPage}. ${apaLink}`;

  const bibLines = [
    `@article{${paper.bibtexKey},`,
    `  author = {${site.author.bibtexName}},`,
    `  title = {${enTitle}},`,
    `  journal = {${paper.journal.translit} (${paper.journal.en})},`,
    `  year = {${paper.year}},`,
    `  number = {${paper.issue}},`,
    `  pages = {${paper.firstPage}--${paper.lastPage}},`,
    paper.issn ? `  issn = {${paper.issn}},` : null,
    paper.doi ? `  doi = {${paper.doi}},` : null,
    `  language = {russian},`,
    `  note = {Original Russian title: ${ruTitle}. Multilingual edition (EN/ZH/RU): ${pageUrlLang}},`,
    `  url = {${doiUrl || pageUrlEn}}`,
    `}`,
  ].filter(Boolean);
  const bibtex = bibLines.join("\n");

  const risLines = [
    "TY  - JOUR",
    `AU  - ${site.author.bibtexName}`,
    `TI  - ${lang === "zh" ? `${zhTitle} [${enTitle}]` : enTitle}`,
    `T2  - ${paper.journal.translit} (${paper.journal.en})`,
    `PY  - ${paper.year}`,
    `IS  - ${paper.issue}`,
    `SP  - ${paper.firstPage}`,
    `EP  - ${paper.lastPage}`,
    paper.issn ? `SN  - ${paper.issn}` : null,
    paper.doi ? `DO  - ${paper.doi}` : null,
    `LA  - Russian`,
    `UR  - ${doiUrl || pageUrlEn}`,
    `N1  - Original Russian title: ${ruTitle}`,
    "ER  -",
  ].filter(Boolean);
  const ris = risLines.join("\n");

  return { apa, bibtex, ris, gost };
}

function renderHead({
  site,
  lang,
  relDir,
  subPath,
  title,
  description,
  keywords,
  ogType = "website",
  extraMeta = "",
  jsonLd = null,
}) {
  const meta = site.langMeta[lang];
  const rootPrefix = rootPrefixFor(relDir);
  const canonicalUrl = absUrl(site, relDir);
  const xDefaultUrl = absUrl(site, pageRelDir(site, site.xDefaultLang, subPath));

  const hreflangLinks = site.languages
    .map((l) => {
      const href = absUrl(site, pageRelDir(site, l, subPath));
      return `  <link rel="alternate" hreflang="${site.langMeta[l].hreflang}" href="${escHtml(href)}">`;
    })
    .join("\n");

  const ogAltLocales = site.languages
    .filter((l) => l !== lang)
    .map((l) => `  <meta property="og:locale:alternate" content="${site.langMeta[l].ogLocale}">`)
    .join("\n");

  const jsonLdScript = jsonLd
    ? `\n  <script type="application/ld+json">\n${escJsonLd(jsonLd)}\n  </script>`
    : "";

  return `<!DOCTYPE html>
<html lang="${meta.htmlLang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(description)}">
  <meta name="keywords" content="${escHtml((keywords || []).join(", "))}">
  <meta name="author" content="${escHtml(site.author.names[lang])}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${escHtml(canonicalUrl)}">
${hreflangLinks}
  <link rel="alternate" hreflang="x-default" href="${escHtml(xDefaultUrl)}">
  <meta property="og:type" content="${escHtml(ogType)}">
  <meta property="og:locale" content="${meta.ogLocale}">
${ogAltLocales}
  <meta property="og:title" content="${escHtml(title)}">
  <meta property="og:description" content="${escHtml(description)}">
  <meta property="og:url" content="${escHtml(canonicalUrl)}">
  <meta property="og:site_name" content="${escHtml(site.author.names[lang])}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escHtml(title)}">
  <meta name="twitter:description" content="${escHtml(description)}">${extraMeta ? `\n${extraMeta}` : ""}
  <link rel="icon" href="${FAVICON_HREF}">
  <link rel="stylesheet" href="${rootPrefix}styles.css?v=${site.assetVersion}">
  <script src="${rootPrefix}app.js?v=${site.assetVersion}" defer></script>${jsonLdScript}
</head>`;
}

function langFlagImg(site, lang, rootPrefix) {
  const flag = site.langMeta[lang].flag;
  if (!flag) return "";
  return `<img src="${escHtml(rootPrefix + flag)}" alt="" class="sg-flag sg-lang-flag" width="18" height="12">`;
}

function renderLangSwitcher(site, currentLang, currentRelDir, subPath) {
  const rootPrefix = rootPrefixFor(currentRelDir);
  const parts = site.languages.map((l) => {
    const label = site.langMeta[l].label;
    const flag = langFlagImg(site, l, rootPrefix);
    if (l === currentLang) {
      return `<span class="sg-lang-item">${flag}<span class="sg-lang-current" aria-current="page">${escHtml(label)}</span></span>`;
    }
    const targetDir = pageRelDir(site, l, subPath);
    const href = hrefTo(currentRelDir, targetDir);
    return `<a class="sg-link sg-lang-item" href="${escHtml(href)}" hreflang="${site.langMeta[l].hreflang}" lang="${site.langMeta[l].htmlLang}">${flag}${escHtml(label)}</a>`;
  });
  return `<div class="sg-lang-switch" aria-label="${escHtml(site.locales[currentLang].langAria)}">[${parts.join('<span class="ascii-sep" aria-hidden="true">|</span>')}]</div>`;
}

function renderHeader({ site, lang, relDir, subPath, navHtml, homeHref }) {
  const logoDesktopHtml = homeHref
    ? `<a class="sg-logo-link" href="${escHtml(homeHref)}" aria-label="Anton Kuchumov"><pre class="sg-logo sg-logo-desktop" aria-hidden="true">${escHtml(LOGO_DESKTOP)}</pre><pre class="sg-logo sg-logo-mobile" aria-hidden="true">${escHtml(LOGO_MOBILE)}</pre></a>`
    : `<pre class="sg-logo sg-logo-desktop" aria-label="Anton Kuchumov">${escHtml(LOGO_DESKTOP)}</pre>

      <pre class="sg-logo sg-logo-mobile" aria-label="WasD // Anton Kuchumov">${escHtml(LOGO_MOBILE)}</pre>`;

  return `    <!-- HEADER: CLASSIC FLAT DOOM ASCII LOGO SITTING DIRECTLY ON MENU LINE -->
    <header class="sg-header">
      <div class="sg-logo-row">
      ${logoDesktopHtml}
      ${renderLangSwitcher(site, lang, relDir, subPath)}
      </div>

      <div class="ascii-rule ascii-rule-top" aria-hidden="true"><span>,</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>.</span></div>

      <nav class="ascii-row" aria-label="${escHtml(site.locales[lang].navAria)}">
        <span class="ascii-pipe" aria-hidden="true">|</span>
        <div class="ascii-row-body">
          <div class="sg-nav-links">${navHtml}</div>
        </div>
        <span class="ascii-pipe" aria-hidden="true">|</span>
      </nav>

      <div class="ascii-rule ascii-rule-bottom" aria-hidden="true"><span>\`</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>'</span></div>
    </header>`;
}

function renderFooter(site, lang) {
  const footer = site.locales[lang].footer;
  return `    <!-- FOOTER -->
    <footer class="sg-footer">
      <div class="ascii-rule" aria-hidden="true"><span>\`</span><span class="ascii-dashes">${ASCII_DASHES}</span><span>'</span></div>
      <div class="sg-footer-text">
        <span>${escHtml(footer.copyright)}</span>
        <span class="sg-footer-quote">${escHtml(footer.quote)}</span>
      </div>
    </footer>`;
}

function renderPaperCitationLine(site, paper, lang) {
  if (lang === "ru") {
    return `${site.author.citationNames.ru} // ${paper.journal.ru}. ${paper.year}. № ${paper.issue}. С. ${paper.firstPage}–${paper.lastPage}.`;
  }
  if (lang === "zh") {
    return `${site.author.apaName} // ${paper.journal.zh}（${paper.journal.translit}）, ${paper.year}, (${paper.issue}): ${paper.firstPage}–${paper.lastPage}.`;
  }
  return `${site.author.apaName} // ${paper.journal.en} (${paper.journal.translit}), ${paper.year}, No. ${paper.issue}, pp. ${paper.firstPage}–${paper.lastPage}.`;
}

function renderHomepage(site, papers, lang) {
  const t = site.locales[lang];
  const relDir = pageRelDir(site, lang, "");
  const rootPrefix = rootPrefixFor(relDir);
  const canonicalUrl = absUrl(site, relDir);

  const navOrder = [
    "profile",
    "projects",
    "youtube",
    "awards",
    "education",
    "publications",
    "contacts",
  ];
  const navHtml =
    `<span class="sg-label">${escHtml(t.navLabel)}</span> ` +
    navOrder
      .map((key) => `<a class="sg-link" href="#${key}">${escHtml(t.nav[key])}</a>`)
      .join(' <span class="ascii-sep" aria-hidden="true">|</span> ');

  const personJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${absUrl(site, "")}#person`,
        name: site.author.names[lang],
        alternateName: [
          site.author.names.ru,
          site.author.names.en,
          site.author.names.zh,
          "WasD",
        ],
        url: canonicalUrl,
        image: absUrl(site, "avatar.jpg"),
        email: `mailto:${site.author.email}`,
        affiliation: {
          "@type": "CollegeOrUniversity",
          name: site.author.affiliations[lang],
        },
        sameAs: buildAuthorSameAs(site),
      },
      {
        "@type": "WebSite",
        "@id": `${absUrl(site, "")}#website`,
        name: t.siteTitle,
        url: canonicalUrl,
        inLanguage: site.langMeta[lang].htmlLang,
        author: { "@id": `${absUrl(site, "")}#person` },
      },
    ],
  };

  const head = renderHead({
    site,
    lang,
    relDir,
    subPath: "",
    title: t.siteTitle,
    description: t.metaDescription,
    keywords: t.metaKeywords,
    ogType: "profile",
    jsonLd: personJsonLd,
  });

  const projectsHtml = t.projects.items
    .map(
      (item) => `            <li>
              <span class="sg-bullet" aria-hidden="true">*</span>
              <div>
                <a class="sg-link" href="${escHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escHtml(item.name)}</a> <span class="sg-count">(${escHtml(item.years)})</span>
                <div class="sg-note">${escHtml(item.note)}</div>
              </div>
            </li>`
    )
    .join("\n");

  const youtubeHtml = t.youtube.items
    .map(
      (item) => `            <li>
              <span class="sg-bullet" aria-hidden="true">*</span>
              <div>
                <a class="sg-link" href="${escHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escHtml(item.name)}</a>
                <div class="sg-note">${escHtml(item.note)}</div>
              </div>
            </li>`
    )
    .join("\n");

  const awardsHtml = t.awards.items
    .map(
      (item) => `            <li>
              <span class="sg-star" aria-hidden="true">*</span>
              <div class="sg-text">${escHtml(item.prefix)}<span class="sg-accent">${escHtml(item.accent)}</span>${escHtml(item.suffix)} <span class="sg-count">(${escHtml(item.year)})</span></div>
            </li>`
    )
    .join("\n");

  const educationHtml = t.education.items
    .map(
      (item) => `            <li>
              <span class="sg-bullet" aria-hidden="true">*</span>
              <div>
                <span class="sg-accent">${escHtml(item.institution)}</span> <span class="sg-count">(${escHtml(item.years)})</span>
                <div class="sg-note">${escHtml(item.note)}</div>
              </div>
            </li>`
    )
    .join("\n");

  const papersHtml = papers
    .map((paper) => {
      const pContent = paper.content[lang];
      const paperHref = hrefTo(relDir, pageRelDir(site, lang, `papers/${paper.slug}`));
      const langLinks = site.languages
        .map((l) => {
          const href = hrefTo(relDir, pageRelDir(site, l, `papers/${paper.slug}`));
          return `[<a class="sg-link" href="${escHtml(href)}" hreflang="${site.langMeta[l].hreflang}">${escHtml(site.langMeta[l].label)}</a>]`;
        })
        .join(" ");
      const doiBadge = paper.doi
        ? ` [<a class="sg-link" href="https://doi.org/${escHtml(paper.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>]`
        : "";
      const journalBadge = paper.journal.publisherUrl
        ? ` [<a class="sg-link" href="${escHtml(paper.journal.publisherUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(t.paperUi.journal)}</a>]`
        : "";

      return `            <li>
              <span class="sg-bullet" aria-hidden="true">*</span>
              <div>
                <a class="sg-link" href="${escHtml(paperHref)}">${escHtml(pContent.title)}</a> <span class="sg-count">(${paper.year})</span>
                <div class="sg-note">${escHtml(renderPaperCitationLine(site, paper, lang))}</div>
                <div class="sg-paper-mini-links">${langLinks}${doiBadge}${journalBadge}</div>
              </div>
            </li>`;
    })
    .join("\n");

  const archiveHref = hrefTo(relDir, pageRelDir(site, lang, "papers"));
  const profiles = buildAuthorProfilesList(site);
  const profilesRow = profiles.length
    ? `\n          <div class="sg-contacts-row sg-profiles-row">
            <span class="sg-text">${escHtml(t.contacts.profilesLabel)}</span>
            ${profiles
              .map(
                (p) =>
                  `<a class="sg-link" href="${escHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escHtml(p.label)}</a>`
              )
              .join('<span class="ascii-sep" aria-hidden="true">|</span>')}
          </div>`
    : "";

  const profileParas = t.profile.paragraphs
    .map((p) => `            <p class="sg-para">\n              ${escHtml(p)}\n            </p>`)
    .join("\n");

  return `${head}
<body>
  <div class="sg-page">
${renderHeader({ site, lang, relDir, subPath: "", navHtml, homeHref: null })}

    <!-- MAIN 2-COLUMN SOGAMED LAYOUT -->
    <main class="sg-columns">
      <!-- LEFT COLUMN -->
      <div class="sg-col sg-col-left">
        <section class="sg-section" id="profile">
          <h2 class="sg-heading">${escHtml(t.profile.heading)}</h2>
          <div class="sg-profile-body">
            <img src="${rootPrefix}avatar.jpg" alt="${escHtml(t.profile.avatarAlt)}" class="sg-avatar" width="160" height="160">
            <p class="sg-para sg-profile-title">
              <span class="sg-profile-name">${escHtml(t.profile.name)}</span> <span class="sg-city"><img src="${rootPrefix}ru.gif" alt="${escHtml(t.profile.flagAlt)}" class="sg-flag" width="18" height="12"> ${escHtml(t.profile.city)}</span>
            </p>
${profileParas}
          </div>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-section" id="projects">
          <h2 class="sg-heading">${escHtml(t.projects.heading)}</h2>
          <ul class="sg-list">
${projectsHtml}
          </ul>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-section" id="youtube">
          <h2 class="sg-heading">${escHtml(t.youtube.heading)}</h2>
          <ul class="sg-list">
${youtubeHtml}
          </ul>
          <div class="ascii-divider ascii-divider-mobile" aria-hidden="true">${ASCII_DASHES}</div>
        </section>
      </div>

      <!-- RIGHT COLUMN -->
      <div class="sg-col sg-col-right">
        <section class="sg-section" id="awards">
          <h2 class="sg-heading">${escHtml(t.awards.heading)}</h2>
          <ul class="sg-list">
${awardsHtml}
          </ul>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-section" id="education">
          <h2 class="sg-heading">${escHtml(t.education.heading)}</h2>
          <ul class="sg-list">
${educationHtml}
          </ul>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-section" id="publications">
          <h2 class="sg-heading">${escHtml(t.publications.heading)}</h2>
          <ul class="sg-list">
${papersHtml}
          </ul>
          <div class="sg-archive-more">
            <span class="sg-bracket">[<a class="sg-link" href="${escHtml(archiveHref)}">${escHtml(t.publications.archiveLink)}</a>]</span>
          </div>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-section" id="contacts">
          <h2 class="sg-heading">${escHtml(t.contacts.heading)}</h2>
          <div class="sg-contacts-row">
            <span class="sg-text">${escHtml(t.contacts.emailLabel)}</span>
            <a class="sg-link" href="mailto:${escHtml(site.author.email)}">${escHtml(site.author.email)}</a>
            <span class="sg-bracket">[<button type="button" class="sg-link sg-inline-btn" data-copy="${escHtml(site.author.email)}" data-label="${escHtml(t.contacts.copy)}" data-copied="${escHtml(t.contacts.copied)}">${escHtml(t.contacts.copy)}</button>]</span>
          </div>${profilesRow}
        </section>
      </div>
    </main>

${renderFooter(site, lang)}
  </div>
</body>
</html>
`;
}

function renderPapersArchive(site, papers, lang) {
  const t = site.locales[lang];
  const ui = t.paperUi;
  const subPath = "papers";
  const relDir = pageRelDir(site, lang, subPath);
  const homeHref = hrefTo(relDir, pageRelDir(site, lang, ""));
  const canonicalUrl = absUrl(site, relDir);

  const navHtml =
    `<span class="sg-label">${escHtml(t.navLabel)}</span> ` +
    `<a class="sg-link" href="${escHtml(homeHref)}">${escHtml(ui.backToHome)}</a>` +
    ` <span class="ascii-sep" aria-hidden="true">|</span> ` +
    `<span class="sg-accent">${escHtml(ui.allPapers)}</span>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: t.publications.archiveHeading,
    description: t.publications.archiveDescription,
    url: canonicalUrl,
    inLanguage: site.langMeta[lang].htmlLang,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: papers.map((paper, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: absUrl(site, pageRelDir(site, lang, `papers/${paper.slug}`)),
        name: paper.content[lang].title,
      })),
    },
  };

  const head = renderHead({
    site,
    lang,
    relDir,
    subPath,
    title: t.publications.archiveTitle,
    description: t.publications.archiveDescription,
    keywords: t.metaKeywords,
    ogType: "website",
    jsonLd,
  });

  const cardsHtml = papers
    .map((paper) => {
      const pContent = paper.content[lang];
      const paperHref = hrefTo(relDir, pageRelDir(site, lang, `papers/${paper.slug}`));
      const langLinks = site.languages
        .map((l) => {
          const href = hrefTo(relDir, pageRelDir(site, l, `papers/${paper.slug}`));
          return `[<a class="sg-link" href="${escHtml(href)}" hreflang="${site.langMeta[l].hreflang}">${escHtml(site.langMeta[l].label)}</a>]`;
        })
        .join(" ");
      const doiLink = paper.doi
        ? ` [<a class="sg-link" href="https://doi.org/${escHtml(paper.doi)}" target="_blank" rel="noopener noreferrer">DOI: ${escHtml(paper.doi)}</a>]`
        : "";
      const journalLink = paper.journal.publisherUrl
        ? ` [<a class="sg-link" href="${escHtml(paper.journal.publisherUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(ui.publisherLink)}</a>]`
        : "";
      const originalLine =
        lang !== "ru"
          ? `<div class="sg-note">${escHtml(ui.originalTitle)}: ${escHtml(paper.content.ru.title)}</div>`
          : "";

      return `        <article class="sg-paper-card">
          <h2 class="sg-paper-card-title">
            <a class="sg-link" href="${escHtml(paperHref)}">${escHtml(pContent.title)}</a> <span class="sg-count">(${paper.year})</span>
          </h2>
          ${originalLine}
          <div class="sg-note">${escHtml(renderPaperCitationLine(site, paper, lang))}</div>
          <p class="sg-para sg-paper-card-abstract">${escHtml(pContent.abstract.objective)} ${escHtml(pContent.abstract.results)}</p>
          <div class="sg-paper-card-actions">
            <span class="sg-bracket">[<a class="sg-link" href="${escHtml(paperHref)}">${escHtml(t.publications.readLabel)}</a>]</span>
            ${langLinks}${doiLink}${journalLink}
          </div>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </article>`;
    })
    .join("\n");

  return `${head}
<body>
  <div class="sg-page">
${renderHeader({ site, lang, relDir, subPath, navHtml, homeHref })}

    <main class="sg-article">
      <header class="sg-paper-header">
        <h1 class="sg-page-title">${escHtml(t.publications.archiveHeading)}</h1>
        <p class="sg-para">${escHtml(t.publications.archiveIntro)}</p>
        <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
      </header>

      <section class="sg-paper-list" aria-label="${escHtml(t.publications.heading)}">
${cardsHtml}
      </section>
    </main>

${renderFooter(site, lang)}
  </div>
</body>
</html>
`;
}

function renderPaperSection(sec) {
  const parts = [`        <section class="sg-paper-section">`, `          <h2 class="sg-heading">${escHtml(sec.heading)}</h2>`];

  if (Array.isArray(sec.paragraphs)) {
    for (const para of sec.paragraphs) {
      parts.push(`          <p class="sg-para">${escHtml(para)}</p>`);
    }
  }

  if (Array.isArray(sec.list) && sec.list.length) {
    parts.push(`          <ul class="sg-list sg-paper-bullets">`);
    for (const item of sec.list) {
      parts.push(`            <li><span class="sg-bullet" aria-hidden="true">*</span><div class="sg-text">${escHtml(item)}</div></li>`);
    }
    parts.push(`          </ul>`);
  }

  if (sec.table && Array.isArray(sec.table.headers) && Array.isArray(sec.table.rows)) {
    const renderTableRow = (cells, role) => {
      const cellHtml = cells
        .map((cell, idx) => {
          const cellRole = role === "columnheader" ? "columnheader" : "cell";
          const sep = idx < cells.length - 1 ? `<span class="ascii-sep" aria-hidden="true">|</span>` : "";
          return `<div class="ascii-table-cell" role="${cellRole}">${escHtml(cell)}</div>${sep}`;
        })
        .join("");
      const headClass = role === "columnheader" ? " ascii-table-head" : "";
      return `            <div class="ascii-box-body ascii-table-row${headClass}" role="row">
              ${asciiPipeRail()}
              <div class="ascii-table-cells">${cellHtml}</div>
              ${asciiPipeRail()}
            </div>`;
    };
    parts.push(`          <div class="ascii-box sg-table-wrap" role="table">`);
    parts.push(`            ${asciiRuleTop()}`);
    parts.push(renderTableRow(sec.table.headers, "columnheader"));
    parts.push(`            ${asciiRuleMid()}`);
    sec.table.rows.forEach((row, idx) => {
      parts.push(renderTableRow(row, "cell"));
      if (idx < sec.table.rows.length - 1) parts.push(`            ${asciiRuleMid()}`);
    });
    parts.push(`            ${asciiRuleBottom()}`);
    parts.push(`          </div>`);
  }

  if (sec.note) {
    parts.push(`          <p class="sg-note">${escHtml(sec.note)}</p>`);
  }

  parts.push(`        </section>`);
  return parts.join("\n");
}

function renderPaperPage(site, paper, lang) {
  const t = site.locales[lang];
  const ui = t.paperUi;
  const p = paper.content[lang];
  const subPath = `papers/${paper.slug}`;
  const relDir = pageRelDir(site, lang, subPath);
  const homeHref = hrefTo(relDir, pageRelDir(site, lang, ""));
  const archiveHref = hrefTo(relDir, pageRelDir(site, lang, "papers"));
  const canonicalUrl = absUrl(site, relDir);
  const ruUrl = absUrl(site, pageRelDir(site, "ru", subPath));
  const enUrl = absUrl(site, pageRelDir(site, "en", subPath));
  const zhUrl = absUrl(site, pageRelDir(site, "zh", subPath));

  const citations = buildCitations(site, paper, lang);
  const risRelPath = `papers/${paper.slug}/citation.ris`;
  const risHref = hrefTo(relDir, risRelPath);

  const journalCitationTitle =
    lang === "ru" ? paper.journal.ru : `${paper.journal.translit} (${paper.journal.en})`;

  const citationMetaLines = [
    `  <meta name="citation_title" content="${escHtml(p.title)}">`,
    `  <meta name="citation_author" content="${escHtml(site.author.citationNames[lang])}">`,
    `  <meta name="citation_author_institution" content="${escHtml(site.author.affiliations[lang])}">`,
    `  <meta name="citation_publication_date" content="${escHtml(paper.publicationDate || String(paper.year))}">`,
    `  <meta name="citation_journal_title" content="${escHtml(journalCitationTitle)}">`,
    `  <meta name="citation_issue" content="${escHtml(paper.issue)}">`,
    `  <meta name="citation_firstpage" content="${escHtml(paper.firstPage)}">`,
    `  <meta name="citation_lastpage" content="${escHtml(paper.lastPage)}">`,
    paper.issn ? `  <meta name="citation_issn" content="${escHtml(paper.issn)}">` : null,
    paper.doi ? `  <meta name="citation_doi" content="${escHtml(paper.doi)}">` : null,
    `  <meta name="citation_language" content="${site.langMeta[lang].htmlLang}">`,
    `  <meta name="citation_keywords" content="${escHtml(p.keywords.join("; "))}">`,
    `  <meta name="citation_abstract_html_url" content="${escHtml(canonicalUrl)}">`,
    paper.journal.publisherUrl
      ? `  <meta name="citation_public_url" content="${escHtml(paper.journal.publisherUrl)}">`
      : null,
    `  <meta name="DC.title" content="${escHtml(p.title)}">`,
    `  <meta name="DC.creator" content="${escHtml(site.author.citationNames[lang])}">`,
    `  <meta name="DC.date" content="${escHtml(String(paper.year))}">`,
    `  <meta name="DC.language" content="${site.langMeta[lang].htmlLang}">`,
    `  <meta name="DC.publisher" content="${escHtml(journalCitationTitle)}">`,
    paper.doi ? `  <meta name="DC.identifier" content="doi:${escHtml(paper.doi)}">` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const combinedAbstract = [
    p.abstract.background,
    p.abstract.objective,
    p.abstract.methods,
    p.abstract.results,
    p.abstract.conclusions,
  ]
    .filter(Boolean)
    .join(" ");

  const authorObj = {
    "@type": "Person",
    name: site.author.names[lang],
    alternateName: [site.author.names.ru, site.author.names.en, site.author.names.zh],
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: site.author.affiliations[lang],
    },
    url: absUrl(site, pageRelDir(site, lang, "")),
  };
  if (site.author.orcid) {
    authorObj.sameAs = site.author.orcid.startsWith("http")
      ? site.author.orcid
      : `https://orcid.org/${site.author.orcid}`;
  }

  const scholarlyJsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: p.title,
    ...(lang !== "ru" ? { alternativeHeadline: paper.content.ru.title } : {}),
    author: authorObj,
    datePublished: String(paper.year),
    inLanguage: site.langMeta[lang].htmlLang,
    isPartOf: {
      "@type": "PublicationIssue",
      issueNumber: String(paper.issue),
      isPartOf: {
        "@type": "Periodical",
        name: journalCitationTitle,
        ...(paper.issn ? { issn: paper.issn } : {}),
      },
    },
    pageStart: String(paper.firstPage),
    pageEnd: String(paper.lastPage),
    ...(paper.doi
      ? {
          identifier: {
            "@type": "PropertyValue",
            propertyID: "DOI",
            value: paper.doi,
          },
        }
      : {}),
    abstract: combinedAbstract,
    keywords: p.keywords,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    sameAs: [
      paper.doi ? `https://doi.org/${paper.doi}` : null,
      paper.journal.publisherUrl || null,
    ].filter(Boolean),
    ...(lang !== "ru"
      ? { translationOfWork: { "@type": "ScholarlyArticle", "@id": ruUrl, url: ruUrl, inLanguage: "ru" } }
      : {
          workTranslation: [
            { "@type": "ScholarlyArticle", "@id": enUrl, url: enUrl, inLanguage: "en" },
            { "@type": "ScholarlyArticle", "@id": zhUrl, url: zhUrl, inLanguage: "zh-Hans" },
          ],
        }),
  };

  const head = renderHead({
    site,
    lang,
    relDir,
    subPath,
    title: `${p.title} :: ${site.author.names[lang]}`,
    description: p.metaDescription,
    keywords: p.keywords,
    ogType: "article",
    extraMeta: citationMetaLines,
    jsonLd: scholarlyJsonLd,
  });

  const navHtml =
    `<span class="sg-label">${escHtml(t.navLabel)}</span> ` +
    `<a class="sg-link" href="${escHtml(homeHref)}">${escHtml(ui.backToHome)}</a>` +
    ` <span class="ascii-sep" aria-hidden="true">|</span> ` +
    `<a class="sg-link" href="${escHtml(archiveHref)}">${escHtml(ui.allPapers)}</a>`;

  const metaRows = [];
  if (lang !== "ru") {
    metaRows.push({ label: ui.originalTitle, valueHtml: escHtml(paper.content.ru.title) });
  }
  metaRows.push({
    label: ui.author,
    valueHtml: `${escHtml(site.author.names[lang])}${
      site.author.orcid
        ? ` <span class="sg-bracket">[<a class="sg-link" href="${escHtml(
            site.author.orcid.startsWith("http")
              ? site.author.orcid
              : `https://orcid.org/${site.author.orcid}`
          )}" target="_blank" rel="noopener noreferrer">ORCID</a>]</span>`
        : ""
    }`,
  });
  metaRows.push({ label: ui.affiliation, valueHtml: escHtml(site.author.affiliations[lang]) });
  const journalLine =
    lang === "ru"
      ? `${paper.journal.ru}, ${paper.year}, № ${paper.issue}, с. ${paper.firstPage}–${paper.lastPage}`
      : lang === "zh"
      ? `${paper.journal.zh}（${paper.journal.translit}），${paper.year} 年第 ${paper.issue} 期，第 ${paper.firstPage}–${paper.lastPage} 页`
      : `${paper.journal.en} (${paper.journal.translit}), ${paper.year}, No. ${paper.issue}, pp. ${paper.firstPage}–${paper.lastPage}`;
  metaRows.push({
    label: ui.journal,
    valueHtml: escHtml(journalLine),
  });
  if (paper.issn) {
    metaRows.push({ label: ui.issn, valueHtml: escHtml(paper.issn) });
  }
  if (paper.doi) {
    metaRows.push({
      label: ui.doi,
      valueHtml: `<a class="sg-link" href="https://doi.org/${escHtml(paper.doi)}" target="_blank" rel="noopener noreferrer">${escHtml(paper.doi)}</a>`,
    });
  }

  const officialLinks = [];
  if (paper.journal.publisherUrl) {
    officialLinks.push(
      `[<a class="sg-link" href="${escHtml(paper.journal.publisherUrl)}" target="_blank" rel="noopener noreferrer">${escHtml(ui.publisherLink)}</a>]`
    );
  }
  if (paper.doi) {
    officialLinks.push(
      `[<a class="sg-link" href="https://doi.org/${escHtml(paper.doi)}" target="_blank" rel="noopener noreferrer">${escHtml(ui.doiLink)}</a>]`
    );
  }
  if (officialLinks.length) {
    metaRows.push({ label: ui.journalLinksLabel, valueHtml: officialLinks.join(" ") });
  }

  if (Array.isArray(paper.relatedUrls) && paper.relatedUrls.length) {
    const relBadges = paper.relatedUrls.map(
      (relLink) =>
        `[<a class="sg-link" href="${escHtml(relLink.url)}" target="_blank" rel="noopener noreferrer">${escHtml(relLink.label[lang] || relLink.label.en)}</a>]`
    );
    metaRows.push({ label: ui.relatedLabel, valueHtml: relBadges.join(" ") });
  }

  const langRowHtml = site.languages
    .map((l) => {
      const label = `${site.langMeta[l].label} (${site.langMeta[l].nativeName})`;
      if (l === lang) {
        return `<span class="sg-accent">${escHtml(label)}</span>`;
      }
      const href = hrefTo(relDir, pageRelDir(site, l, subPath));
      return `<a class="sg-link" href="${escHtml(href)}" hreflang="${site.langMeta[l].hreflang}">${escHtml(label)}</a>`;
    })
    .join(' <span class="ascii-sep" aria-hidden="true">|</span> ');
  metaRows.push({ label: ui.otherLanguages, valueHtml: langRowHtml });

  const metaListHtml = metaRows
    .map(
      (row) => `          <div class="sg-meta-row">
            <dt class="sg-meta-key">${escHtml(row.label)}:</dt>
            <dd class="sg-meta-val">${row.valueHtml}</dd>
          </div>`
    )
    .join("\n");

  const abstractKeys = ["background", "objective", "methods", "results", "conclusions"];
  const abstractHtml = abstractKeys
    .filter((k) => p.abstract && p.abstract[k])
    .map(
      (k) => `          <p class="sg-para"><span class="sg-label">${escHtml(ui.structuredLabels[k])}:</span> ${escHtml(p.abstract[k])}</p>`
    )
    .join("\n");

  const keywordsHtml = p.keywords
    .map((kw) => `<span class="sg-kw">[${escHtml(kw)}]</span>`)
    .join(" ");

  const noticeText = ui.abstractOnlyNotice;
  const contentHeading = ui.highlightsHeading;

  const sectionsHtml = (p.sections || []).map(renderPaperSection).join("\n\n");

  const referencesHtml =
    Array.isArray(p.references) && p.references.length
      ? `\n        <section class="sg-paper-section">
          <h2 class="sg-heading">${escHtml(ui.referencesHeading)}</h2>
          <ol class="sg-ref-list">
${p.references.map((ref) => `            <li>${escHtml(ref)}</li>`).join("\n")}
          </ol>
        </section>`
      : "";

  const citeOrder = lang === "ru" ? ["gost", "apa", "bibtex", "ris"] : ["apa", "bibtex", "ris", "gost"];
  const citeTabsHtml = citeOrder
    .map(
      (fmt, idx) =>
        `<button type="button" role="tab" id="cite-tab-${fmt}" aria-controls="cite-panel-${fmt}" aria-selected="${idx === 0 ? "true" : "false"}" class="sg-cite-tab${idx === 0 ? " is-active" : ""}" data-cite-tab="${fmt}">${escHtml(ui.citeFormats[fmt])}</button>`
    )
    .join('<span class="ascii-sep" aria-hidden="true">|</span>');

  const citePanelsHtml = citeOrder
    .map(
      (fmt, idx) => `          <div role="tabpanel" id="cite-panel-${fmt}" aria-labelledby="cite-tab-${fmt}" class="sg-cite-panel${idx === 0 ? " is-active" : ""}" data-cite-panel="${fmt}"${idx === 0 ? "" : " hidden"}>
            ${asciiBox(`                <div class="sg-cite-bar">
                  <span class="sg-muted">${escHtml(ui.citeFormats[fmt])}</span>
                  <span>
                    <span class="sg-bracket">[<button type="button" class="sg-link sg-inline-btn" data-copy-target="cite-${fmt}" data-label="${escHtml(ui.copy)}" data-copied="${escHtml(ui.copied)}">${escHtml(ui.copy)}</button>]</span>${
                      fmt === "ris"
                        ? ` <span class="sg-bracket">[<a class="sg-link" href="${escHtml(risHref)}" download="${escHtml(paper.slug)}.ris">${escHtml(ui.downloadRis)}</a>]</span>`
                        : ""
                    }
                  </span>
                </div>
                <pre class="sg-cite-code" id="cite-${fmt}">${escHtml(citations[fmt])}</pre>`)}
          </div>`
    )
    .join("\n");

  return `${head}
<body>
  <div class="sg-page">
${renderHeader({ site, lang, relDir, subPath, navHtml, homeHref })}

    <main class="sg-article">
      <article>
        <header class="sg-paper-header">
          <h1 class="sg-page-title">${escHtml(p.title)}</h1>
          ${asciiBox(`            <dl class="sg-meta-grid">
${metaListHtml}
            </dl>`)}
          ${asciiBox(`            <p class="sg-notice">${escHtml(noticeText)}</p>`, "sg-notice-box")}
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </header>

        <section class="sg-paper-section" id="abstract">
          <h2 class="sg-heading">${escHtml(ui.abstractHeading)}</h2>
${abstractHtml}
          <div class="sg-keywords-row">
            <span class="sg-label">${escHtml(ui.keywordsHeading)}:</span> ${keywordsHtml}
          </div>
          <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>
        </section>

        <section class="sg-paper-body" id="content">
          <div class="sg-section-kicker">${escHtml(contentHeading)}</div>
${sectionsHtml}
        </section>${referencesHtml}

        <div class="ascii-divider" aria-hidden="true">${ASCII_DASHES}</div>

        <section class="sg-paper-section sg-cite-box" id="cite" data-cite-widget>
          <h2 class="sg-heading">${escHtml(ui.citeHeading)}</h2>
          ${asciiBox(`            <div class="sg-cite-tabs" role="tablist" aria-label="${escHtml(ui.citeHeading)}">
              ${citeTabsHtml}
            </div>`)}
${citePanelsHtml}
        </section>
      </article>
    </main>

${renderFooter(site, lang)}
  </div>
</body>
</html>
`;
}

function buildSitemap(site, papers) {
  const today = new Date().toISOString().slice(0, 10);
  const urlEntries = [];

  const groups = [
    { subPath: "", priority: "1.0" },
    { subPath: "papers", priority: "0.9" },
    ...papers.map((paper) => ({ subPath: `papers/${paper.slug}`, priority: "0.9" })),
  ];

  for (const group of groups) {
    const alternates = site.languages.map((l) => ({
      hreflang: site.langMeta[l].hreflang,
      href: absUrl(site, pageRelDir(site, l, group.subPath)),
    }));
    alternates.push({
      hreflang: "x-default",
      href: absUrl(site, pageRelDir(site, site.xDefaultLang, group.subPath)),
    });

    for (const lang of site.languages) {
      const loc = absUrl(site, pageRelDir(site, lang, group.subPath));
      const altXml = alternates
        .map(
          (a) =>
            `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escHtml(a.href)}" />`
        )
        .join("\n");
      urlEntries.push(`  <url>
    <loc>${escHtml(loc)}</loc>
    <lastmod>${today}</lastmod>
    <priority>${group.priority}</priority>
${altXml}
  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join("\n")}
</urlset>
`;
}

function buildRobots(site) {
  return `User-agent: *
Allow: /

Sitemap: ${absUrl(site, "sitemap.xml")}
`;
}

function main() {
  const site = readJson(path.join(DATA_DIR, "site.json"));
  const paperFiles = fs
    .readdirSync(PAPERS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const papers = paperFiles
    .map((f) => readJson(path.join(PAPERS_DIR, f)))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || b.year - a.year);

  const generated = [];

  for (const lang of site.languages) {
    const homeDir = pageRelDir(site, lang, "");
    const homeOut = path.join(ROOT, homeDir, "index.html");
    writeFileEnsureDir(homeOut, renderHomepage(site, papers, lang));
    generated.push(path.relative(ROOT, homeOut));

    const archiveDir = pageRelDir(site, lang, "papers");
    const archiveOut = path.join(ROOT, archiveDir, "index.html");
    writeFileEnsureDir(archiveOut, renderPapersArchive(site, papers, lang));
    generated.push(path.relative(ROOT, archiveOut));

    for (const paper of papers) {
      const paperDir = pageRelDir(site, lang, `papers/${paper.slug}`);
      const paperOut = path.join(ROOT, paperDir, "index.html");
      writeFileEnsureDir(paperOut, renderPaperPage(site, paper, lang));
      generated.push(path.relative(ROOT, paperOut));
    }
  }

  for (const paper of papers) {
    const citations = buildCitations(site, paper, "en");
    const risOut = path.join(ROOT, "papers", paper.slug, "citation.ris");
    writeFileEnsureDir(risOut, `${citations.ris}\n`);
    generated.push(path.relative(ROOT, risOut));
  }

  const sitemapOut = path.join(ROOT, "sitemap.xml");
  writeFileEnsureDir(sitemapOut, buildSitemap(site, papers));
  generated.push("sitemap.xml");

  const robotsOut = path.join(ROOT, "robots.txt");
  writeFileEnsureDir(robotsOut, buildRobots(site));
  generated.push("robots.txt");

  console.log(`Built ${generated.length} files for ${papers.length} papers across ${site.languages.join(", ")}:`);
  for (const f of generated) {
    console.log(`  - ${f}`);
  }
}

main();
