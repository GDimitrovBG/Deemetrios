import React, { useState } from 'react';
import i18n from './i18n';
import { IMG, DRESSES, COLLECTIONS } from './data';
import { Img } from './components';
import { useSeo, orgSchema, websiteSchema } from './seo';
import { getProductCardName, getProductAlt, localizeFabric, collectionLabel } from './seo-helpers';
import { cdnImage, srcsetFor } from './cdn';
import { withLang } from './router';

// =====================================================
//  HOME — 3 hero variations + shared sections
// =====================================================

function HomeHeroV1({ t, setRoute }) {
  return (
    <section className="hero hero-v1">
      <div className="hero-bg" style={{ backgroundImage: `url(${cdnImage(IMG.hero1, 1920)})`, backgroundSize: "cover", backgroundPosition: "center" }}></div>
      <div className="hero-content">
        <div className="top-strip fade-in">
          <span>{t.home.tagline_top_left}</span>
          <span>{t.home.tagline_top_right}</span>
        </div>
        <h1 className="t-display fade-up">
          АРЕТИ
          <em>forever</em>
          <span className="sr-only">{t.home.hero_kw}</span>
        </h1>
        <div className="bottom-strip fade-up delay-2">
          <p className="tag">{t.home.lede}</p>
          <div className="hero-v1-ctas">
            <button className="btn btn-light" onClick={() => setRoute("collection")}>
              {t.home.view_all} <span style={{ fontFamily: "var(--f-serif)", fontSize: 18 }}>→</span>
            </button>
            <button className="btn btn-outline hero-v1-book" onClick={() => setRoute("booking")}>
              {t.home.cta_band_btn} →
            </button>
          </div>
          <div style={{ textAlign: "right", fontSize: 10, letterSpacing: "0.3em", textTransform: "uppercase", opacity: 0.85 }}>
            <div>Demetrios</div>
            <div style={{ fontFamily: "var(--f-serif)", fontSize: 13, fontStyle: "italic", letterSpacing: "0.05em", textTransform: "none", marginTop: 4 }}>Арети · колекция 2027 · София</div>
          </div>
        </div>
      </div>
      <div className="hero-scroll" style={{ color: "var(--bg)" }}>
        <span>{t.home.scroll}</span>
        <span className="line"></span>
      </div>
    </section>
  );
}

function HomeHeroV2({ t, lang, setRoute }) {
  // The hero is the LCP element on the home page. As a CSS background it could
  // only ever load the full ~150KB file; a real <img> with srcset lets a phone
  // pick the 480w (~28KB) variant instead — the single biggest LCP save on
  // mobile, where Search Console has every URL at "needs improvement".
  // The keyword alt also puts the hero into Google Images (64 clicks/period
  // already come from image search).
  const heroSrcset = srcsetFor(IMG.hero2, 1500);
  return (
    <section className="hero-v2">
      <div className="hero-img" style={{ position: "relative", overflow: "hidden" }}>
        <img
          src={cdnImage(IMG.hero2)}
          {...(heroSrcset ? { srcSet: heroSrcset, sizes: "(max-width: 720px) 100vw, (max-width: 1024px) 50vw, 55vw" } : {})}
          alt={t.home.hero_kw}
          fetchpriority="high"
          loading="eager"
          decoding="sync"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }}
        />
      </div>
      <div className="hero-text">
        <div className="fade-up delay-1" style={{ marginTop: 60 }}>
          <h1 className="t-display">
            АРЕТИ
            <em>София.</em>
            <span className="hero-kw">{t.home.hero_kw}</span>
          </h1>
          <p className="lede">{t.home.lede}</p>
        </div>
        <div className="meta-row fade-up delay-3">
          <div className="meta-stack">
            <span style={{ fontFamily: "var(--f-serif)", fontSize: 22, fontStyle: "italic" }}>{{ bg: "Колекция Demetrios 2027", en: "Demetrios Collection 2027", el: "Συλλογή Demetrios 2027" }[lang]}</span>
            <span className="t-meta">{t.home.hero_meta}</span>
          </div>
          <button className="btn btn-solid" onClick={() => setRoute("collection")}>
            {t.home.view_all}
          </button>
        </div>
      </div>
    </section>
  );
}

function HomeHeroV3({ t, setRoute }) {
  return (
    <section className="hero hero-v3">
      <div className="hero-bg" style={{ backgroundImage: `url(${cdnImage(IMG.hero3, 1920)})`, backgroundSize: "cover", backgroundPosition: "center" }}></div>
      <div className="hero-content">
        <div className="top-strip fade-in" style={{ display: "flex", justifyContent: "space-between", width: "100%", fontSize: 10, letterSpacing: "0.32em", textTransform: "uppercase", opacity: 0.85 }}>
          <span>—— Atelier Areti</span>
          <span>The Bridal Edit · 2027</span>
        </div>
        <div style={{ flex: 1 }}></div>
        <h1 className="marquee fade-up">
          АРЕТИ <em>noir.</em>
          <span className="sr-only">{t.home.hero_kw}</span>
        </h1>
        <div className="v3-row fade-up delay-2">
          <p>{t.home.lede}</p>
          <div>
            <div className="v3-num">12</div>
            <span>silhouettes · demetrios</span>
          </div>
          <div style={{ textAlign: "right" }}>
            <button className="btn btn-light" onClick={() => setRoute("collection")}>
              {t.home.view_all}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CollectionPreview({ t, setRoute, lang, favorites = [], toggleFavorite, goProduct, goCollection }) {
  const [activeCol, setActiveCol] = useState(null);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const dresses = activeCol
    ? DRESSES.filter(d => d.collection === activeCol).slice(0, 6)
    : DRESSES.slice(0, 6);

  const activeColData = COLLECTIONS.find(c => c.id === activeCol);
  const activeLabel = activeColData ? collectionLabel(activeColData, lang) : (lang === "bg" ? "Всички колекции" : "All collections");

  const pick = (id) => { setActiveCol(id); setSelectorOpen(false); };

  return (
    <section className="section">
      <div className="sec-head">
        <div className="left">{t.home.collection_meta_left}</div>
        <h2>
          <span style={{ display: "block", fontSize: "0.42em", letterSpacing: "0.4em", color: "var(--ink-mute)", textTransform: "uppercase", marginBottom: 16 }}>
            {activeColData ? collectionLabel(activeColData, lang) : t.home.collection_eye}
          </span>
          {t.home.collection_title} <em>{activeColData ? collectionLabel(activeColData, lang).split(" ")[0].toLowerCase() : t.home.collection_title_em}</em>
        </h2>
        <div className="right">{t.home.collection_meta_right}</div>
      </div>

      {/* Desktop tabs */}
      <div className="preview-tabs-wrap">
        <div className="preview-tabs">
          <button className={`preview-tab ${!activeCol ? "active" : ""}`} onClick={() => pick(null)}>
            {lang === "bg" ? "Всички" : "All"}
          </button>
          {COLLECTIONS.map(c => (
            <button key={c.id} className={`preview-tab ${activeCol === c.id ? "active" : ""}`} onClick={() => pick(c.id)}>
              {collectionLabel(c, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile selector */}
      <div className="col-selector-wrap">
        <button className="col-selector-btn" onClick={() => setSelectorOpen(o => !o)}>
          <span className="col-selector-label">{activeLabel}</span>
          <svg className={`col-selector-chev ${selectorOpen ? "open" : ""}`} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" width="16" height="16">
            <polyline points="4,7 10,13 16,7"/>
          </svg>
        </button>
        {selectorOpen && (
          <div className="col-selector-drop">
            <div className={`col-selector-opt ${!activeCol ? "active" : ""}`} onClick={() => pick(null)}>
              <span>{lang === "bg" ? "Всички колекции" : "All collections"}</span>
              {!activeCol && <span className="col-sel-check">✓</span>}
            </div>
            {COLLECTIONS.map(c => (
              <div key={c.id} className={`col-selector-opt ${activeCol === c.id ? "active" : ""}`} onClick={() => pick(c.id)}>
                <div>
                  <div className="col-sel-name">{collectionLabel(c, lang)}</div>
                  <div className="col-sel-desc">{lang === "bg" ? c.desc_bg.split("—")[0] : c.desc_en.split(".")[0]}</div>
                </div>
                {activeCol === c.id && <span className="col-sel-check">✓</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="dress-grid">
        {dresses.map((d) => (
          <DressCard key={d.ref} d={d} lang={lang} onClick={() => goProduct ? goProduct(d.ref) : setRoute("product")} isFav={favorites.includes(d.ref)} toggleFavorite={toggleFavorite} />
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 48, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
        <button className="btn btn-solid" onClick={() => goCollection ? goCollection(null) : setRoute("collection")}>
          {t.home.view_all} <span style={{ fontFamily: "var(--f-serif)", fontSize: 16 }}>→</span>
        </button>
      </div>
    </section>
  );
}

function DressCardBase({ d, lang, onClick, isFav = false, toggleFavorite }) {
  const t = i18n[lang];
  const name = getProductCardName(d, lang);
  const sil = lang === "bg" ? d.silhouette : d.silhouette_en;
  const imgAlt = getProductAlt(d, lang, 0);
  return (
    <article className="dress-card" onClick={onClick}>
      {(d.season === "2027" || d.badge) && <span className="badge">{d.season === "2027" ? (lang === "bg" ? "Ново" : lang === "el" ? "Νέο" : "New") : d.badge}</span>}
      {toggleFavorite && (
        <button
          className={`fav-btn ${isFav ? "on" : ""}`}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(d.ref); }}
          aria-label="Добави в любими"
        >
          <svg viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" width="16" height="16">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      )}
      <Img src={d.img} alt={imgAlt} className="dress-img" width={600} height={800} />
      <span className="quick">{lang === "bg" ? "Виж" : "View"} · {d.ref}</span>
      <div className="dress-info">
        <div>
          {/* Real <a href> — the only crawlable path from grids to product pages.
              Click is handled by the card's onClick; preventDefault stops full reload. */}
          <h3><a href={withLang(`/product/${d.ref}`, lang)} onClick={(e) => e.preventDefault()}>{name}</a></h3>
          <div className="meta">{sil}{d.fabric ? ` · ${localizeFabric(d.fabric, lang)}` : ""}</div>
        </div>
        {d.price > 0 && <div className="price">{t.common.from} {d.price.toLocaleString(lang === "bg" ? "bg-BG" : "en-US")} {t.common.bgn}</div>}
      </div>
    </article>
  );
}

// Memoized so toggling one favorite re-renders only that card, not the whole
// grid (100+ cards on /collection). onClick identity is intentionally ignored
// in the comparator — it only navigates by d.ref, which never changes. Big INP
// win on grid pages.
const DressCard = React.memo(DressCardBase, (a, b) =>
  a.d === b.d && a.lang === b.lang && a.isFav === b.isFav && a.toggleFavorite === b.toggleFavorite
);

function StorySection({ t, setRoute }) {
  return (
    <section className="section">
      <div className="editorial">
        <div>
          <Img src="/images/atelier-story.webp" alt="Сватбен салон Арети — интериор на бутика в София, булчински рокли Demetrios" className="editorial-img" width={900} height={1100} />
        </div>
        <div className="editorial-content">
          <div className="t-eyebrow" style={{ marginBottom: 24 }}>{t.home.story_eye}</div>
          <h3>{t.home.story_title} <em>{t.home.story_title_em}</em></h3>
          <p>{t.home.story_p1}</p>
          <p>{t.home.story_p2}</p>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => setRoute("about")}>
            {t.home.story_cta} →
          </button>
        </div>
      </div>
    </section>
  );
}

function ServicesSection({ t, lang }) {
  const items = [
    { title: t.home.service_1_title, desc: t.home.service_1_desc, num: "01" },
    { title: t.home.service_2_title, desc: t.home.service_2_desc, num: "02" },
    { title: t.home.service_3_title, desc: t.home.service_3_desc, num: "03" },
  ];
  return (
    <section className="section section-tight" style={{ background: "var(--bg-soft)", maxWidth: "100%" }}>
      <div style={{ maxWidth: "var(--maxw)", margin: "0 auto" }}>
        <div className="sec-head">
          <div className="left">{{ bg: "— Услугата", en: "— The service", el: "— Η υπηρεσία" }[lang]}</div>
          <h2>
            <span className="t-eyebrow" style={{ display: "block", marginBottom: 14 }}>{t.home.services_eye}</span>
            {t.home.services_title} <em>{t.home.services_title_em}</em>
          </h2>
          <div className="right">{{ bg: "III · процеса", en: "III · the process", el: "III · η διαδικασία" }[lang]}</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, borderTop: "1px solid var(--rule)" }}>
          {items.map((s, i) => (
            <div key={i} style={{ padding: "48px 28px", borderRight: i < 2 ? "1px solid var(--rule)" : "0", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 56, color: "var(--champagne-deep)", lineHeight: 0.9 }}>{s.num}</div>
              <h3 style={{ fontFamily: "var(--f-serif)", fontSize: 28, fontWeight: 400, lineHeight: 1.15 }}>{s.title}</h3>
              <p style={{ fontFamily: "var(--f-serif)", fontSize: 16, lineHeight: 1.5, color: "var(--ink-soft)" }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MarqueeStrip({ lang }) {
  const base = lang === "en"
    ? ["Wedding dresses", "2027 Demetrios", "Handcrafted", "Sofia"]
    : lang === "el" ? ["Νυφικά", "2027 Demetrios", "Χειροποίητα", "Σόφια"]
    : ["Булчински рокли", "2027 Demetrios", "Ръчна изработка", "София"];
  const items = [...base, ...base];
  return (
    <div className="marquee-strip">
      <div className="marquee-track">
        {items.map((x, i) => (
          <React.Fragment key={i}>
            <span>{i % 2 ? <em>{x}</em> : x}</span>
            <span className="sep"></span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function PriceRangesSection({ t, lang, setRoute }) {
  const ranges = [
    {
      name: "Cosmobella",
      range: "1 000 – 1 700 €",
      desc: lang === "bg" ? "Модерна и смела — за булката с индивидуален стил." : lang === "el" ? "Μοντέρνα και τολμηρή — για τη νύφη με προσωπικό στυλ." : "Modern and bold — for the bride with individual style.",
      id: "cosmobella",
    },
    {
      name: "Demetrios",
      range: "1 300 – 2 500 €",
      desc: lang === "bg" ? "Класическа и елегантна булчинска линия." : lang === "el" ? "Κλασική και κομψή νυφική σειρά." : "Classic and elegant bridal line.",
      id: "demetrios",
    },
    {
      name: "Destination",
      range: "1 000 – 1 400 €",
      desc: lang === "bg" ? "Романтични рокли за сватба навсякъде по света." : lang === "el" ? "Ρομαντικά νυφικά για γάμο οπουδήποτε στον κόσμο." : "Romantic gowns for a wedding anywhere in the world.",
      id: "destination",
    },
    {
      name: "Platinum",
      range: "2 500 – 4 000 €",
      desc: lang === "bg" ? "Луксозна серия с богата бродерия и кристали." : lang === "el" ? "Πολυτελής σειρά με πλούσιο κέντημα και κρύσταλλα." : "Luxury series with rich embroidery and crystals.",
      id: "platinum",
    },
  ];
  return (
    <section className="section section-tight" style={{ background: "var(--ink)", color: "var(--bg)", maxWidth: "100%" }}>
      <div style={{ maxWidth: "var(--maxw)", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div className="t-eyebrow" style={{ color: "var(--champagne)", marginBottom: 16 }}>— {lang === "bg" ? "Ценови диапазон" : "Price ranges"} —</div>
          <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(32px, 4vw, 56px)", color: "var(--bg)", fontWeight: 400 }}>
            {lang === "bg" ? "Колекции" : "Collections"}{" "}
            <em style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", color: "var(--champagne)" }}>
              {lang === "bg" ? "и цени" : "& prices"}
            </em>
          </h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1, background: "rgba(255,255,255,0.08)" }}>
          {ranges.map((r) => (
            <div
              key={r.id}
              style={{ padding: "40px 32px", background: "var(--ink)", cursor: "pointer", transition: "background 0.2s" }}
              onClick={() => setRoute("collection")}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
              onMouseLeave={e => e.currentTarget.style.background = "var(--ink)"}
            >
              <div style={{ fontFamily: "var(--f-serif)", fontSize: 11, letterSpacing: "0.35em", textTransform: "uppercase", color: "var(--champagne)", marginBottom: 14 }}>{r.name}</div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: "clamp(26px, 3vw, 42px)", color: "var(--bg)", lineHeight: 1, marginBottom: 14 }}>{r.range}</div>
              <div style={{ fontFamily: "var(--f-serif)", fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>{r.desc}</div>
            </div>
          ))}
        </div>
        <div style={{ textAlign: "center", marginTop: 44 }}>
          <button className="btn btn-light" onClick={() => setRoute("collection")}>
            {t.home.view_all} →
          </button>
        </div>
      </div>
    </section>
  );
}

function ReviewsSection({ t }) {
  const r = t.home;
  return (
    <section className="reviews-section">
      <div className="reviews-inner">
        <div className="reviews-head">
          <div className="t-eyebrow reviews-eye">{r.reviews_eye}</div>
          <h2 className="reviews-title">{r.reviews_title} <em>{r.reviews_title_em}</em></h2>
          <p className="reviews-lede">{r.reviews_lede}</p>
        </div>
        <div className="reviews-grid">
          {r.reviews.map((rev, i) => (
            <figure key={i} className="review-card">
              <div className="review-stars" aria-label="5 stars">★★★★★</div>
              <blockquote className="review-quote">{rev.q}</blockquote>
              <figcaption className="review-author">— {rev.n}</figcaption>
            </figure>
          ))}
        </div>
        <div className="reviews-foot">
          <a
            className="btn"
            href="https://www.google.com/maps/search/?api=1&query=%D0%90%D1%80%D0%B5%D1%82%D0%B8+%D0%91%D1%83%D0%BB%D1%87%D0%B8%D0%BD%D1%81%D0%BA%D0%B8+%D0%A1%D0%B0%D0%BB%D0%BE%D0%BD+%D0%A1%D0%BE%D1%84%D0%B8%D1%8F"
            target="_blank"
            rel="noopener noreferrer"
          >
            {r.reviews_link}
          </a>
        </div>
      </div>
    </section>
  );
}

function CtaBand({ t, setRoute, lang }) {
  return (
    <section style={{ background: "var(--ink)", color: "var(--bg)", padding: "120px var(--gutter)" }}>
      <div style={{ maxWidth: 980, margin: "0 auto", textAlign: "center" }}>
        <div className="t-eyebrow" style={{ color: "var(--champagne)", marginBottom: 20 }}>{{ bg: "— Запазване —", en: "— Booking —", el: "— Κράτηση —" }[lang]}</div>
        <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(56px, 7vw, 112px)", lineHeight: 0.95, marginBottom: 28 }}>
          {t.home.cta_band.split(" ").slice(0, 2).join(" ")}{" "}
          <em style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", color: "var(--champagne)" }}>
            {t.home.cta_band.split(" ").slice(2).join(" ")}
          </em>
        </h2>
        <button className="btn btn-light" onClick={() => setRoute("booking")} style={{ marginTop: 16 }}>
          {t.home.cta_band_btn} →
        </button>
      </div>
    </section>
  );
}

function HomePage({ lang, setRoute, heroVariant, favorites = [], toggleFavorite, goProduct, goCollection }) {
  const t = i18n[lang];
  const Hero = heroVariant === "split" ? HomeHeroV2 : heroVariant === "noir" ? HomeHeroV3 : HomeHeroV1;
  useSeo({
    // Keyword first: "булчински рокли" is the highest-impression query the
    // homepage competes for; the Greek title leads with "τιμές Βουλγαρίας",
    // the reason Greek brides cross the border in the first place.
    title: {
      bg: "Булчински рокли София — салон Арети, Demetrios от 1992 г.",
      en: "Wedding Dresses Sofia, Bulgaria — Areti · Demetrios since 1992",
      el: "Νυφικά Demetrios στη Σόφια σε τιμές Βουλγαρίας | Areti",
    }[lang],
    description: {
      bg: "Официален представител на Demetrios в България от 1992 г. Булчински салон в Лозенец, София — над 100 рокли, консултация и корекции. Запазете час.",
      en: "Official Demetrios representative in Bulgaria since 1992. Bridal salon in Sofia — over 100 dresses, consultation and alterations. Book a fitting.",
      el: "Αυθεντικά νυφικά Demetrios στη Σόφια — 1.000 έως 4.000 €, τιμές Βουλγαρίας. Μιλάμε ελληνικά, 3,5 ώρες από τη Θεσσαλονίκη. Κλείστε ραντεβού.",
    }[lang],
    image: IMG.hero1,
    url: "/",
    lang,
    keywords: {
      bg: "булчински рокли, сватбени рокли, Demetrios, София, Арети",
      en: "wedding dresses Bulgaria, wedding dresses Sofia, bridal shop Sofia, Demetrios Bulgaria, buy wedding dress Bulgaria",
      el: "νυφικά Σόφια, νυφικά Βουλγαρία, Demetrios, τιμές νυφικών, Areti",
    }[lang],
    jsonLd: { "@graph": [orgSchema(lang), websiteSchema()] },
    jsonLdId: "home",
  });
  return (
    <div className="page-enter">
      <Hero t={t} lang={lang} setRoute={setRoute} />
      <CollectionPreview t={t} setRoute={setRoute} lang={lang} favorites={favorites} toggleFavorite={toggleFavorite} goProduct={goProduct} goCollection={goCollection} />
      <MarqueeStrip lang={lang} />
      <StorySection t={t} setRoute={setRoute} />
      <PriceRangesSection t={t} lang={lang} setRoute={setRoute} />
      <ServicesSection t={t} lang={lang} />
      <ReviewsSection t={t} />
      {lang === "el" && <GreekSeoSection setRoute={setRoute} />}
      {lang === "en" && <EnglishSeoSection setRoute={setRoute} />}
      <CtaBand t={t} setRoute={setRoute} lang={lang} />
    </div>
  );
}

// English-market SEO block, rendered only on /en/. Targets the queries
// international and destination-wedding brides use — "wedding dresses Bulgaria",
// "wedding dresses Sofia", "buy a wedding dress in Bulgaria" — with real,
// crawlable copy and internal links, not keyword stuffing.
function EnglishSeoSection({ setRoute }) {
  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "64px 24px" }}>
      <div className="t-eyebrow" style={{ color: "var(--champagne)", marginBottom: 16 }}>— For international brides</div>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(26px,3.6vw,38px)", fontWeight: 400, margin: "0 0 16px", textWrap: "balance" }}>
        Wedding dresses in Bulgaria — authentic Demetrios in Sofia
      </h2>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-soft)", maxWidth: "64ch", marginBottom: 14 }}>
        Brides searching for <strong>wedding dresses in Bulgaria</strong> and <strong>wedding dresses in Sofia</strong> choose
        Areti because the same original Demetrios designs cost far less here than in Western Europe. As the official Demetrios
        representative in Bulgaria since 1992, we carry over 100 gowns in Sofia, priced from €1,000 to €4,000, with alterations
        done in our own atelier.
      </p>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-soft)", maxWidth: "64ch", marginBottom: 24 }}>
        Whether you live in Bulgaria, are planning a destination wedding, or are travelling from abroad to buy your gown, our
        team welcomes you in English by appointment. Every dress is an authentic Demetrios, delivered directly from the brand.
      </p>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 14 }}>
        <a href="/en/collection" onClick={(e) => { e.preventDefault(); setRoute("collection"); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>Browse the collection →</a>
        <a href="/en/booking" onClick={(e) => { e.preventDefault(); setRoute("booking"); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>Book a fitting →</a>
        <a href="/en/demetrios" onClick={(e) => { e.preventDefault(); setRoute("demetrios"); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>About Demetrios →</a>
      </div>
    </section>
  );
}

// Greek-market SEO block, rendered only on /el/. Targets the exact queries
// Greek brides use — "Νυφικά Βουλγαρία" and "Νυφικά Σόφια" — which competitors
// already rank for. Real, crawlable copy with internal links into the Greek
// section, not keyword stuffing.
function GreekSeoSection({ setRoute }) {
  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "64px 24px" }}>
      <div className="t-eyebrow" style={{ color: "var(--champagne)", marginBottom: 16 }}>— Για νύφες από την Ελλάδα</div>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(26px,3.6vw,38px)", fontWeight: 400, margin: "0 0 16px", textWrap: "balance" }}>
        Νυφικά Βουλγαρία — γιατί οι νύφες από την Ελλάδα επιλέγουν τη Σόφια
      </h2>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-soft)", maxWidth: "64ch", marginBottom: 14 }}>
        Όλο και περισσότερες νύφες αναζητούν <strong>νυφικά Βουλγαρία</strong> και <strong>νυφικά Σόφια</strong>, γιατί
        τα ίδια αυθεντικά σχέδια Demetrios κοστίζουν σημαντικά λιγότερο από ό,τι στην Ελλάδα. Στην Areti — επίσημος
        αντιπρόσωπος της Demetrios στη Βουλγαρία από το 1992 — θα βρείτε πάνω από 100 μοντέλα σε τιμές από 1.000 έως 4.000 €,
        με εξυπηρέτηση στα ελληνικά.
      </p>
      <p style={{ fontSize: 16, lineHeight: 1.75, color: "var(--ink-soft)", maxWidth: "64ch", marginBottom: 24 }}>
        Η Σόφια απέχει περίπου 3,5 ώρες οδικώς από τη Θεσσαλονίκη. Πολλές νύφες συνδυάζουν την πρόβα με ένα σαββατοκύριακο
        στην πόλη — και φεύγουν με ένα αυθεντικό νυφικό Demetrios και τις προσαρμογές να γίνονται στο δικό μας ατελιέ.
      </p>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 14 }}>
        <a href="/el/collection" onClick={(e) => { e.preventDefault(); setRoute("collection"); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>Δείτε τη συλλογή →</a>
        <a href="/el/times/" style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>Τιμές νυφικών →</a>
        <a href="/el/odigos/" style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>Οδηγός για νύφες από την Ελλάδα →</a>
      </div>
    </section>
  );
}

export { HomePage, DressCard };
