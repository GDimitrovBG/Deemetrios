import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import i18n from './i18n';
import { IMG, DRESSES, COLLECTIONS } from './data';
import { Img } from './components';
import { DressCard } from './home';
import { useSeo, breadcrumbSchema, faqSchema, blogPostPath } from './seo';
import { BLOG_POSTS } from './blog_data';
import { getProductHeading, getProductAlt, enhancedProductSchema, collectionItemListSchema, localizeFabric, buildProductDescription, buildProductSpecs, buildProductTitle, collectionLabel } from './seo-helpers';
import { withLang, blogHref } from './router';
import { trackPhoneCall } from './analytics';

// =====================================================
//  CATALOG: Collection grid, Product detail, Accessories
// =====================================================

function FilterPanel({ t, lang, filters, setFilters, onClose }) {
  const tg = t.collection.groups;
  const togglePill = (group, val) => {
    const cur = filters[group] || [];
    setFilters({ ...filters, [group]: cur.includes(val) ? cur.filter(x => x !== val) : [...cur, val] });
  };
  return (
    <div className="filter-panel">
      <div className="inner">
        <div>
          <h5>{tg.silhouette}</h5>
          <div className="filter-options">
            {t.collection.silhouettes.map(s => (
              <span key={s} className={`filter-pill ${(filters.silhouette || []).includes(s) ? "on" : ""}`} onClick={() => togglePill("silhouette", s)}>{s}</span>
            ))}
          </div>
        </div>
        <div>
          <h5>{tg.fabric}</h5>
          <div className="filter-options">
            {t.collection.fabrics.map(s => (
              <span key={s} className={`filter-pill ${(filters.fabric || []).includes(s) ? "on" : ""}`} onClick={() => togglePill("fabric", s)}>{s}</span>
            ))}
          </div>
        </div>
        <div>
          <h5>{tg.neckline}</h5>
          <div className="filter-options">
            {t.collection.necklines.map(s => (
              <span key={s} className={`filter-pill ${(filters.neckline || []).includes(s) ? "on" : ""}`} onClick={() => togglePill("neckline", s)}>{s}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 20;
// During build-time prerender, render the full grid so every product gets a
// crawlable <a href> link from its collection page (fixes orphan products).
const INITIAL_PAGE_SIZE = (typeof window !== 'undefined' && window.__PRERENDER__) ? 10_000 : PAGE_SIZE;

function applyFiltersAndSort(list, filters, sortBy) {
  let result = [...list];
  const sf = filters.silhouette || [];
  if (sf.length) result = result.filter(d => sf.includes(d.silhouette));
  return result;
}

const SILHOUETTE_KEY = {
  "А-силует": "aline", "Прав": "column", "Принцеса": "ballgown", "Сирена": "mermaid", "Балон": "ballgown", "Ампир": "empire",
  "A-line": "aline", "Column": "column", "Ball Gown": "ballgown", "Mermaid": "mermaid", "Empire": "empire",
};

const COLLECTION_FAQ = {
  bg: [
    { q: "Къде да намеря сватбени рокли в София?", a: "Салонът на Арети се намира в кв. Лозенец, София (ул. Крум Попов 63) и предлага над 100 сватбени и булчински рокли на място — оригинални модели Demetrios в 5 силуета и 4 колекции. Можете да пробвате неограничен брой рокли по предварителен час, а всички корекции се извършват в ателието на място." },
    { q: "Колко струват булчинските рокли в Арети?", a: "Цените на булчинските рокли в Арети варират в зависимост от колекцията: Cosmobella от 1 000 до 1 800 €, Demetrios от 1 500 до 2 800 €, Destination Romance от 1 200 до 2 000 €, а Demetrios Platinum — от 2 500 до 4 000 €. В цената са включени консултация с личен стилист и една безплатна корекция." },
    { q: "Какви силуети булчински рокли предлагате?", a: "В салона в София разполагаме с над 100 рокли в 5 основни силуета: А-силует (универсален и флатериращ), русалка (подчертава извивките), принцеса (обемна пола с корсет), права линия (елегантен минимализъм) и бохо (леки материи и свободни кройки). Всеки силует е достъпен в различни тъкани — от дантела и тюл до коприна и сатен." },
    { q: "Кога да започна търсенето на сватбена рокля?", a: "Препоръчваме да започнете 8 до 12 месеца преди сватбата. Ако избраната рокля не е налична в шоурума, поръчката от Demetrios отнема 3–4 месеца, плюс 1–2 месеца за корекции. За по-спешни случаи имаме рокли в наличност, които могат да бъдат коригирани за 2–3 седмици." },
    { q: "Предлагате ли достъпни булчински рокли?", a: "Да. Колекцията Cosmobella предлага елегантни булчински рокли от 1 000 €, а Destination Romance — леки рокли за дестинационни сватби от 1 200 €. Периодично организираме и намаления на модели от предишни сезони. Всички рокли са оригинални Demetrios с гаранция за качество." },
    { q: "Какво включва пробата на булчинска рокля?", a: "Пробата трае около 60–90 минути и включва: лична консултация със стилист, който подбира рокли по вашата фигура и предпочитания; проба на неограничен брой модели от всички колекции; съвети за аксесоари и воал. Пробата е безплатна и по предварителен час." },
    { q: "Мога ли да поръчам рокля, която не е в шоурума?", a: "Да. Като официален представител на Demetrios в България, можем да поръчаме всеки модел от текущите колекции, включително Demetrios, Cosmobella, Platinum и Destination Romance. Доставката отнема 3–4 месеца. Показваме ви каталозите и мострените тъкани на място." },
    { q: "Правите ли корекции на роклята?", a: "Да. В ателието работи Кети — шивачка с многогодишен опит в булчинска мода. Една безплатна корекция е включена в цената на всяка рокля. Корекциите включват скъсяване, стесняване, добавяне на подплати или промяна на деколтето. Отнема 1–2 седмици." },
    { q: "Колко рокли мога да пробвам на една среща?", a: "Няма ограничение — можете да пробвате толкова рокли, колкото желаете. Стилистът подбира 5–8 модела въз основа на вашите предпочитания, но ако харесате и други, ги добавяме без проблем. Средно булките пробват 6–10 рокли преди да направят своя избор." },
    { q: "Давате ли булчински рокли под наем?", a: "Арети е салон за продажба на оригинални булчински рокли Demetrios, а не под наем. Вярваме, че роклята за най-важния ден трябва да е само ваша — ушита по вашата фигура и съхранена като спомен. За булки с по-ограничен бюджет предлагаме достъпната колекция Cosmobella от 1 000 € и периодични намаления на модели от предишни сезони, които често излизат по-изгодно от наема." },
  ],
  en: [
    { q: "Where can I find wedding dresses in Sofia?", a: "Areti's salon is in Lozenets, Sofia (63 Krum Popov St) and carries over 100 wedding and bridal dresses on site — original Demetrios styles across 5 silhouettes and 4 collections. You can try on an unlimited number of gowns by appointment, and all alterations are done in our in-house atelier." },
    { q: "How much do wedding dresses cost at Areti?", a: "Prices vary by collection: Cosmobella from €1,000 to €1,800, Demetrios from €1,500 to €2,800, Destination Romance from €1,200 to €2,000, and Demetrios Platinum from €2,500 to €4,000. A consultation and one free alteration are included." },
    { q: "What silhouettes do you offer?", a: "We carry over 100 dresses in 5 silhouettes: A-line, mermaid, ball gown, column and boho. Each is available in various fabrics including lace, tulle, silk and satin." },
    { q: "When should I start looking for a wedding dress?", a: "We recommend starting 8–12 months before the wedding. Custom orders from Demetrios take 3–4 months, plus 1–2 months for alterations. For urgent timelines, we have in-stock dresses that can be altered within 2–3 weeks." },
    { q: "Do you offer affordable wedding dresses?", a: "Yes. Cosmobella starts from €1,000, and Destination Romance from €1,200. We also run seasonal sales on previous-season styles. All dresses are original Demetrios with a quality guarantee." },
    { q: "What does a fitting appointment include?", a: "A 60–90 minute session with a personal stylist who selects gowns based on your figure and preferences. You can try an unlimited number of dresses. The appointment is free and by reservation." },
    { q: "Can I order a dress not in the showroom?", a: "Yes. As the official Demetrios representative in Bulgaria, we can order any current-season style. Delivery takes 3–4 months. We show you the full catalogue and fabric swatches in the salon." },
    { q: "Do you offer alterations?", a: "Yes. Our in-house seamstress Keti specializes in bridal alterations. One free alteration is included with every dress. Turnaround is 1–2 weeks." },
    { q: "How many dresses can I try on?", a: "There's no limit. Our stylist pre-selects 5–8 gowns based on your preferences, but you can add more. Most brides try 6–10 before making their choice." },
    { q: "Do you rent wedding dresses?", a: "Areti sells original Demetrios wedding dresses rather than renting. We believe the dress for your most important day should be yours alone — tailored to your figure and kept as a keepsake. For brides on a tighter budget, our Cosmobella collection starts from €1,000, and seasonal sales on previous-season styles often work out cheaper than renting." },
  ],
  el: [
    { q: "Πού θα βρω νυφικά στη Σόφια;", a: "Το κατάστημα Areti βρίσκεται στη συνοικία Lozenets της Σόφιας (οδός Krum Popov 63) και έχει πάνω από 100 νυφικά επί τόπου — αυθεντικά μοντέλα Demetrios σε 5 σιλουέτες και 4 συλλογές. Μπορείτε να δοκιμάσετε απεριόριστο αριθμό νυφικών με ραντεβού, και όλες οι μεταποιήσεις γίνονται στο δικό μας εργαστήριο." },
    { q: "Πόσο κοστίζουν τα νυφικά στην Areti;", a: "Οι τιμές διαφέρουν ανά συλλογή: Cosmobella από 1.000 έως 1.800 €, Demetrios από 1.500 έως 2.800 €, Destination Romance από 1.200 έως 2.000 € και Demetrios Platinum από 2.500 έως 4.000 €. Η συμβουλευτική και μία δωρεάν μεταποίηση περιλαμβάνονται." },
    { q: "Αξίζει να έρθω από την Ελλάδα για νυφικό στη Σόφια;", a: "Η Σόφια απέχει περίπου 3,5–4 ώρες οδικώς από τη Θεσσαλονίκη. Στην Areti βρίσκετε αυθεντικά νυφικά Demetrios με τιμές σε ευρώ, πάνω από 100 μοντέλα για δοκιμή σε μία επίσκεψη και μεταποιήσεις επί τόπου. Κλείστε ραντεβού από πριν, ώστε η στυλίστρια να έχει ετοιμάσει μοντέλα για εσάς." },
    { q: "Ποιες σιλουέτες νυφικών προσφέρετε;", a: "Έχουμε πάνω από 100 νυφικά σε 5 σιλουέτες: γραμμή Α, γοργόνα, πριγκίπισσα, ίσια γραμμή και boho. Η καθεμία διατίθεται σε διάφορα υφάσματα, όπως δαντέλα, τούλι, μετάξι και σατέν." },
    { q: "Πότε να αρχίσω να ψάχνω νυφικό;", a: "Προτείνουμε 8–12 μήνες πριν από τον γάμο. Η παραγγελία από τη Demetrios διαρκεί 3–4 μήνες, συν 1–2 μήνες για μεταποιήσεις. Για επείγουσες περιπτώσεις έχουμε νυφικά σε απόθεμα που μπορούν να μεταποιηθούν μέσα σε 2–3 εβδομάδες." },
    { q: "Έχετε οικονομικά νυφικά;", a: "Ναι. Η συλλογή Cosmobella ξεκινά από 1.000 € και η Destination Romance από 1.200 €. Κάνουμε επίσης εποχιακές εκπτώσεις σε μοντέλα προηγούμενης σεζόν. Όλα τα νυφικά είναι αυθεντικά Demetrios με εγγύηση ποιότητας." },
    { q: "Τι περιλαμβάνει το ραντεβού δοκιμής;", a: "Μια συνεδρία 60–90 λεπτών με προσωπική στυλίστρια, που επιλέγει νυφικά με βάση τη σιλουέτα και τις προτιμήσεις σας. Μπορείτε να δοκιμάσετε απεριόριστο αριθμό νυφικών. Το ραντεβού είναι δωρεάν και με κράτηση." },
    { q: "Μπορώ να παραγγείλω νυφικό που δεν υπάρχει στο κατάστημα;", a: "Ναι. Ως επίσημος αντιπρόσωπος της Demetrios στη Βουλγαρία, μπορούμε να παραγγείλουμε οποιοδήποτε μοντέλο της τρέχουσας σεζόν. Η παράδοση διαρκεί 3–4 μήνες. Στο κατάστημα σας δείχνουμε ολόκληρο τον κατάλογο και δείγματα υφασμάτων." },
    { q: "Κάνετε μεταποιήσεις;", a: "Ναι. Η μοδίστρα μας, η Κέτι, ειδικεύεται στις μεταποιήσεις νυφικών. Μία δωρεάν μεταποίηση περιλαμβάνεται σε κάθε νυφικό. Ο χρόνος ολοκλήρωσης είναι 1–2 εβδομάδες." },
    { q: "Πόσα νυφικά μπορώ να δοκιμάσω;", a: "Δεν υπάρχει όριο. Η στυλίστρια προεπιλέγει 5–8 νυφικά με βάση τις προτιμήσεις σας, αλλά μπορείτε να προσθέσετε κι άλλα. Οι περισσότερες νύφες δοκιμάζουν 6–10 πριν αποφασίσουν." },
    { q: "Νοικιάζετε νυφικά;", a: "Η Areti πουλά αυθεντικά νυφικά Demetrios και δεν τα νοικιάζει. Πιστεύουμε ότι το νυφικό της πιο σημαντικής σας μέρας πρέπει να είναι μόνο δικό σας — προσαρμοσμένο στη σιλουέτα σας και να το κρατήσετε ως ενθύμιο. Για μικρότερο προϋπολογισμό, η Cosmobella ξεκινά από 1.000 € και οι εποχιακές εκπτώσεις συχνά βγαίνουν φθηνότερες από την ενοικίαση." },
  ],
};

const SILHOUETTE_INFO = {
  bg: {
    aline:    { name: "А-силует", desc: "Универсалният избор — стеснява се от рамената и се разширява плавно от талията. Подходящ за всеки тип фигура. Подчертава талията, скрива бедрата и създава елегантен, хармоничен силует." },
    mermaid:  { name: "Русалка", desc: "Прилепва тялото до коленете и се разширява драматично. Перфектен за булки, които искат да подчертаят извивките си. Изисква увереност и е зашеметяващ на снимки." },
    ballgown: { name: "Принцеса", desc: "Класическата приказна рокля — прилепнал корсет и обемна пола. Създава впечатляващ ефект при влизане в залата. Идеален за голяма сватба в хотел или църква." },
    column:   { name: "Права линия", desc: "Елегантен минимализъм — следва контурите на тялото без излишен обем. Модерен и изтънчен избор за булки с висока фигура или за градска/дестинационна сватба." },
    empire:   { name: "Бохо", desc: "Свободни, леки тъкани и романтична естетика. Лека и удобна кройка, подходяща за сватби на открито, на плаж или в природата. Често с флорални елементи и мека дантела." },
  },
  en: {
    aline:    { name: "A-line", desc: "The universal choice — narrows at the shoulders and flows from the waist. Flattering on every body type, it emphasizes the waist and creates an elegant silhouette." },
    mermaid:  { name: "Mermaid", desc: "Hugs the body to the knees and flares dramatically. Perfect for brides who want to accentuate their curves." },
    ballgown: { name: "Ball gown", desc: "The classic fairytale dress — fitted bodice with a voluminous skirt. Ideal for grand venues and big celebrations." },
    column:   { name: "Column", desc: "Elegant minimalism that follows the body's contours. A modern, refined choice for tall brides or destination weddings." },
    empire:   { name: "Boho", desc: "Light, flowing fabrics with romantic aesthetics. Comfortable and perfect for outdoor, beach or garden weddings." },
  },
  el: {
    aline:    { name: "Γραμμή Α", desc: "Η πιο ευέλικτη επιλογή — εφαρμόζει στο πάνω μέρος και ανοίγει απαλά από τη μέση. Κολακεύει κάθε σωματότυπο, τονίζει τη μέση και κρύβει τους γοφούς." },
    mermaid:  { name: "Γοργόνα", desc: "Αγκαλιάζει το σώμα μέχρι τα γόνατα και ανοίγει δραματικά. Ιδανική για νύφες που θέλουν να αναδείξουν τις καμπύλες τους." },
    ballgown: { name: "Πριγκίπισσα", desc: "Το κλασικό παραμυθένιο νυφικό — εφαρμοστό μπούστο και πλούσια φούστα. Ιδανικό για μεγάλες αίθουσες και μεγάλες γιορτές." },
    column:   { name: "Ίσια γραμμή", desc: "Κομψός μινιμαλισμός που ακολουθεί το περίγραμμα του σώματος. Μοντέρνα, εκλεπτυσμένη επιλογή για ψηλές νύφες ή γάμους σε προορισμό." },
    empire:   { name: "Boho", desc: "Ελαφριά, ρευστά υφάσματα και ρομαντική αισθητική. Άνετο και ιδανικό για γάμους σε εξωτερικό χώρο, στην παραλία ή σε κήπο." },
  },
};

// Guide silhouette keys → landing-page slugs (only the 3 with real stock).
const GUIDE_KEY_TO_SLUG = { aline: "a-siluet", mermaid: "rusalka", ballgown: "printsesa" };

function CollectionSeoContent({ lang, setRoute, goSilhouette, goMaterial, goCity }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const faq = COLLECTION_FAQ[lang] || COLLECTION_FAQ.bg;
  const sil = SILHOUETTE_INFO[lang] || SILHOUETTE_INFO.bg;
  const [faqOpen, setFaqOpen] = useState({});

  const silCounts = useMemo(() => {
    const counts = {};
    DRESSES.filter(d => d.collection !== "evening").forEach(d => {
      const key = SILHOUETTE_KEY[d.silhouette] || "other";
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, []);

  return (
    <section className="collection-seo" style={{ maxWidth: 820, margin: "0 auto", padding: "64px 24px 0" }}>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(28px, 3.5vw, 42px)", fontWeight: 400, marginBottom: 12 }}>
        {T("Булчински и сватбени рокли — наръчник по силуети", "Wedding dresses — silhouette guide", "Νυφικά — οδηγός για σιλουέτες")}
      </h2>
      <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 15, color: "var(--ink-soft)", marginBottom: 32 }}>
        {T("Изборът на силует е първата и най-важна стъпка. Ето кратък наръчник за петте основни типа сватбени рокли, които ще намерите в нашия салон.", "Choosing the right silhouette is the first and most important step. Here's a quick guide to the five main types of wedding dresses in our salon.", "Η επιλογή σιλουέτας είναι το πρώτο και πιο σημαντικό βήμα. Ακολουθεί ένας σύντομος οδηγός για τους πέντε βασικούς τύπους νυφικών που θα βρείτε στο κατάστημά μας στη Σόφια.")}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 48 }}>
        {Object.entries(sil).map(([key, { name, desc }]) => {
          const slug = GUIDE_KEY_TO_SLUG[key];
          const hasPage = slug && (silCounts[key] || 0) > 0;
          return (
          <div key={key} style={{ borderTop: "2px solid var(--champagne-deep)", paddingTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <h3 style={{ fontFamily: "var(--f-display)", fontSize: 20, fontWeight: 400 }}>
                {hasPage
                  ? <a href={withLang(`/collection/silueti/${slug}`, lang)} onClick={(e) => { e.preventDefault(); goSilhouette && goSilhouette(slug); }} style={{ color: "inherit" }}>{name}</a>
                  : name}
              </h3>
              <span style={{ fontSize: 13, color: "var(--ink-mute)" }}>{silCounts[key] || 0} {T("модела", "styles", "μοντέλα")}</span>
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--ink-soft)" }}>{desc}</p>
            {hasPage && (
              <a href={withLang(`/collection/silueti/${slug}`, lang)} onClick={(e) => { e.preventDefault(); goSilhouette && goSilhouette(slug); }} style={{ fontSize: 13, color: "var(--ink-soft)", textDecoration: "underline" }}>
                {T(`Вижте роклите ${name.toLowerCase()} →`, `See ${name.toLowerCase()} dresses →`, `Δείτε τα νυφικά «${name}» →`)}
              </a>
            )}
          </div>
        );})}
      </div>

      {/* Free-tool cross-link: the quiz is a strong next step for a visitor
          still deciding, and a useful internal link into the product pages. */}
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 40 }}>
        {T("Не сте сигурна кой силует ви отива? ", "Not sure which silhouette suits you? ", "Δεν είστε σίγουρη ποια σιλουέτα σας ταιριάζει; ")}
        <a href={withLang("/kviz", lang)} onClick={(e) => { e.preventDefault(); setRoute("quiz"); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 4 }}>
          {T("Направете безплатния тест за булчинска рокля →", "Take the free wedding dress quiz →", "Κάντε το δωρεάν τεστ νυφικού →")}
        </a>
      </p>

      {/* Material landing pages — internal-link entry point. Mirrors the
          silhouette guide above and feeds the /collection/materii/* pages. */}
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 40 }}>
        {T("Разгледайте булчинските рокли и по материя: ", "Browse wedding dresses by fabric: ", "Δείτε τα νυφικά ανά ύφασμα: ")}
        {[["dantela", T("дантела", "lace", "δαντέλα")], ["tyul", T("тюл", "tulle", "τούλι")], ["saten", T("сатен", "satin", "σατέν")], ["mikado", T("микадо", "mikado", "μικάντο")]].map(([slug, label], i, arr) => (
          <span key={slug}>
            <a href={withLang(`/collection/materii/${slug}`, lang)} onClick={(e) => { e.preventDefault(); goMaterial && goMaterial(slug); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 4 }}>{label}</a>{i < arr.length - 1 ? " · " : ""}
          </span>
        ))}
      </p>

      {/* City landing pages — Varna & Plovdiv are the biggest markets after
          Sofia (GA4). Entry point + internal links into the city pages. */}
      {isBg && (
        <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 40 }}>
          Идвате от друг град?{" "}
          {[["varna", "булки от Варна"], ["plovdiv", "булки от Пловдив"], ["burgas", "булки от Бургас"]].map(([slug, label], i, arr) => (
            <span key={slug}>
              <a href={withLang(`/collection/gradove/${slug}`, lang)} onClick={(e) => { e.preventDefault(); goCity && goCity(slug); }} style={{ color: "var(--ink)", textDecoration: "underline", textUnderlineOffset: 4 }}>{label}</a>{i < arr.length - 1 ? " · " : ""}
            </span>
          ))}
          {" "}— вижте как протича изборът и пробата.
        </p>
      )}

      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {T("Цени на булчинските рокли", "Wedding dress prices", "Τιμές νυφικών")}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 24 }}>
        {T("Цените в Арети зависят от колекцията и сложността на изработката. Всички рокли са оригинални Demetrios — с международна гаранция за качество. В цената е включена консултация и една безплатна корекция.", "Prices at Areti depend on the collection and craftsmanship. All dresses are original Demetrios with an international quality guarantee. A consultation and one free alteration are included.", "Οι τιμές στην Areti εξαρτώνται από τη συλλογή και την κατασκευή. Όλα τα νυφικά είναι αυθεντικά Demetrios με διεθνή εγγύηση ποιότητας. Η συμβουλευτική και μία δωρεάν μεταποίηση περιλαμβάνονται στην τιμή.")}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 48 }}>
        {[
          { label: "Cosmobella", range: "1 000 – 1 800 €" },
          { label: "Demetrios", range: "1 500 – 2 800 €" },
          { label: "Destination Romance", range: "1 200 – 2 000 €" },
          { label: "Demetrios Platinum", range: "2 500 – 4 000 €" },
        ].map(c => (
          <div key={c.label} style={{ background: "var(--surface)", padding: "16px 20px", borderRadius: 8 }}>
            <div style={{ fontFamily: "var(--f-display)", fontSize: 16 }}>{c.label}</div>
            <div style={{ fontSize: 15, fontWeight: 500, marginTop: 6 }}>{c.range}</div>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {T("Как да изберете сватбена рокля", "How to choose a wedding dress", "Πώς να επιλέξετε νυφικό")}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 12 }}>
        {T("Изборът на сватбена рокля е едно от най-вълнуващите решения преди сватбата. Препоръчваме да започнете 8–12 месеца предварително — така имате достатъчно време за поръчка по ваш размер и корекции. Запишете се за проба и нашият стилист ще подбере модели, подходящи за вашата фигура, стил и бюджет.", "Choosing a wedding dress is one of the most exciting decisions before the wedding. We recommend starting 8–12 months ahead — this gives enough time for custom orders and alterations. Book a fitting and our stylist will select dresses suited to your figure, style and budget.", "Η επιλογή του νυφικού είναι μία από τις πιο συναρπαστικές αποφάσεις πριν από τον γάμο. Προτείνουμε να ξεκινήσετε 8–12 μήνες νωρίτερα — έτσι υπάρχει αρκετός χρόνος για παραγγελία στο μέγεθός σας και για μεταποιήσεις. Κλείστε ραντεβού για δοκιμή και η στυλίστριά μας θα επιλέξει μοντέλα που ταιριάζουν στη σιλουέτα, το στυλ και τον προϋπολογισμό σας.")}
      </p>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 12 }}>
        {T("В Арети разполагаме с над 100 булчински и сватбени рокли на място в 5 силуета и от 4 колекции на Demetrios. Можете да пробвате неограничен брой модели. Нашата шивачка Кети извършва всички корекции на място — от промяна на дължината до пълна промяна на деколтето.", "At Areti we have over 100 wedding dresses on-site in 5 silhouettes from 4 Demetrios collections. You can try an unlimited number of styles. Our seamstress Keti handles all alterations in-house — from hemming to full neckline modifications.", "Στην Areti έχουμε πάνω από 100 νυφικά στο κατάστημα, σε 5 σιλουέτες από 4 συλλογές Demetrios. Μπορείτε να δοκιμάσετε απεριόριστο αριθμό μοντέλων. Η μοδίστρα μας, η Κέτι, κάνει όλες τις μεταποιήσεις επί τόπου — από το κόντεμα μέχρι την πλήρη αλλαγή ντεκολτέ.")}
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {T("Запази час за проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
        </button>
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 48, fontSize: 14 }}>
        {/* Greek readers get links to the posts that exist in Greek; the
            bg/en guides below have no /el twin and would drop them onto
            a Bulgarian page. */}
        {(lang === "el"
          ? [["dostapni-bulchinski-rokli-sofia", "Οικονομικά νυφικά στη Σόφια →"],
             ["koya-kolektsia-demetrios-da-izberete", "Ποια συλλογή Demetrios να διαλέξετε →"],
             ["bulchinski-rokli-tendentsii-2027", "Τάσεις νυφικών 2027 →"]]
          : [["svatbeni-rokli-kak-da-namerite-perfektnata", isBg ? "Пълен наръчник за избор →" : "Full buying guide →"],
             ["bulchinski-rokli-tseni-2026", isBg ? "Цени 2026 →" : "Prices 2026 →"],
             ["bulchinska-roklia-silueti-narachnik", isBg ? "Наръчник по силуети →" : "Silhouette guide →"]]
        ).map(([slug, label]) => (
          <a key={slug} href={blogHref(slug, lang)} onClick={e => { e.preventDefault(); setRoute(`blog/${slug}`); }} style={{ color: "var(--ink-soft)" }}>
            {label}
          </a>
        ))}
      </div>

      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 20 }}>
        {T("Често задавани въпроси", "Frequently asked questions", "Συχνές ερωτήσεις")}
      </h2>
      <div style={{ borderTop: "1px solid var(--rule)" }}>
        {faq.map((item, i) => (
          <div key={i} style={{ borderBottom: "1px solid var(--rule)" }}>
            <button
              onClick={() => setFaqOpen(prev => ({ ...prev, [i]: !prev[i] }))}
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%",
                padding: "16px 0", background: "none", border: "none", cursor: "pointer", textAlign: "left",
                fontFamily: "var(--f-sans)", fontSize: 15, fontWeight: 500, color: "var(--ink)",
              }}
            >
              <span>{item.q}</span>
              <span style={{ fontSize: 20, lineHeight: 1, flexShrink: 0, marginLeft: 12, color: "var(--ink-mute)", transition: "transform 0.2s", transform: faqOpen[i] ? "rotate(45deg)" : "none" }}>+</span>
            </button>
            <div style={{ maxHeight: faqOpen[i] ? 500 : 0, overflow: "hidden", transition: "max-height 0.3s ease" }}>
              <p style={{ fontSize: 14, lineHeight: 1.7, color: "var(--ink-soft)", padding: "0 0 16px" }}>{item.a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const SUB_COLLECTION_SEO = {
  bg: {
    cosmobella: { heading: "Булчински рокли Cosmobella", price: "1 000 – 1 800 €", text: "Cosmobella е достъпната линия на Demetrios — романтични силуети с флорални апликации, илюзорни деколтета и деликатни презрамки. Идеална за булки, които търсят качество и елегантност на разумна цена. Всички сватбени рокли са оригинални, с международна гаранция.", blogSlug: "bulchinski-rokli-tseni-2026", blogLabel: "Цени на булчинските рокли 2026 →" },
    demetrios: { heading: "Булчински рокли Demetrios", price: "1 500 – 2 800 €", text: "Основната колекция Demetrios предлага пълния спектър от силуети — А-силует, русалка и принцеса. Съвременни сватбени рокли с дантела, бродерия и тюл с мъниста. Водещата линия на бранда с над 40 години традиция в булчинската мода.", blogSlug: "koya-kolektsia-demetrios-da-izberete", blogLabel: "Сравнение на четирите колекции →" },
    platinum: { heading: "Луксозни булчински рокли Demetrios Platinum", price: "2 500 – 4 000 €", text: "Demetrios Platinum е ексклузивната линия за булки, които не правят компромиси. Ръчно апликирани кристали Swarovski, перли и луксозни европейски дантели. Всеки модел изисква над 200 часа ръчна работа — истинско произведение на изкуството.", blogSlug: "luksozni-bulchinski-rokli", blogLabel: "Луксозни булчински рокли — детайлите →" },
    destination: { heading: "Сватбени рокли Destination Romance", price: "1 200 – 2 000 €", text: "Destination Romance е създадена за дестинационни сватби — на плаж, в градина или на открито. Леки сватбени рокли с къси шлейфове и бохо естетика. Удобни и красиви модели, които се пътуват лесно и изглеждат зашеметяващо под слънцето.", blogSlug: "svatbeni-rokli-kak-da-namerite-perfektnata", blogLabel: "Как да намерите перфектната сватбена рокля →" },
    evening: { heading: "Официални, бални и абитуриентски рокли в София", price: "по запитване", text: "Освен булчински рокли, Арети предлага и официални вечерни рокли за специални поводи — абитуриентски бал, сватба като гостенка, кръщене или коктейлно парти. Елегантни абитуриентски рокли и бални рокли в София с богат избор от силуети, цветове и тъкани. Запазете час за проба и нашият стилист ще ви помогне да изберете перфектната рокля за вашето събитие.", blogSlug: "abiturientski-balni-rokli-sofia", blogLabel: "Как да изберете абитуриентска рокля →" },
  },
  en: {
    cosmobella: { heading: "Cosmobella Wedding Dresses", price: "€1,000 – €1,800", text: "Cosmobella is the accessible Demetrios line — romantic silhouettes with floral appliqués, illusion necklines and delicate straps. Perfect for brides seeking quality and elegance at a reasonable price. All dresses are original with an international guarantee.", blogSlug: "bulchinski-rokli-tseni-2026", blogLabel: "Wedding dress prices 2026 →" },
    demetrios: { heading: "Demetrios Wedding Dresses", price: "€1,500 – €2,800", text: "The core Demetrios collection offers the full range of silhouettes — A-line, mermaid and ball gown. Contemporary designs in lace, embroidery and beaded tulle. The brand's flagship line with over 40 years of bridal tradition.", blogSlug: "koya-kolektsia-demetrios-da-izberete", blogLabel: "Compare the four collections →" },
    platinum: { heading: "Luxury Demetrios Platinum Wedding Dresses", price: "€2,500 – €4,000", text: "Demetrios Platinum is the exclusive line for brides who don't compromise. Hand-applied Swarovski crystals, pearls and luxurious European lace. Each gown requires over 200 hours of handwork — a true work of art.", blogSlug: "luksozni-bulchinski-rokli", blogLabel: "Luxury wedding dresses — the details →" },
    destination: { heading: "Destination Romance Wedding Dresses", price: "€1,200 – €2,000", text: "Destination Romance is designed for destination weddings — beach, garden or outdoor. Lightweight fabrics, short trains and boho aesthetics. Comfortable and beautiful gowns that travel easily.", blogSlug: "svatbeni-rokli-kak-da-namerite-perfektnata", blogLabel: "How to find the perfect wedding dress →" },
    evening: { heading: "Evening, Prom & Formal Dresses in Sofia", price: "on request", text: "Beyond wedding gowns, Areti offers formal evening dresses for special occasions — proms, wedding guests, christenings and cocktail parties. Elegant prom and ball dresses in Sofia with a wide selection of silhouettes, colours and fabrics. Book a fitting and our stylist will help you find the perfect dress for your event.", blogSlug: "abiturientski-balni-rokli-sofia", blogLabel: "How to choose a prom dress →" },
  },
  el: {
    cosmobella: { heading: "Νυφικά Cosmobella", price: "1.000 – 1.800 €", text: "Η Cosmobella είναι η πιο προσιτή σειρά της Demetrios — ρομαντικές σιλουέτες με φλοράλ απλικέ, διάφανα ντεκολτέ και λεπτές τιράντες. Ιδανική για νύφες που ζητούν ποιότητα και κομψότητα σε λογική τιμή. Όλα τα νυφικά είναι αυθεντικά, με διεθνή εγγύηση.", blogSlug: "dostapni-bulchinski-rokli-sofia", blogLabel: "Οικονομικά νυφικά στη Σόφια →" },
    demetrios: { heading: "Νυφικά Demetrios", price: "1.500 – 2.800 €", text: "Η βασική συλλογή Demetrios καλύπτει όλο το φάσμα σιλουετών — γραμμή Α, γοργόνα και πριγκίπισσα. Σύγχρονα σχέδια με δαντέλα, κέντημα και τούλι με χάντρες. Η κορυφαία σειρά του οίκου, με πάνω από 40 χρόνια παράδοση στο νυφικό.", blogSlug: "koya-kolektsia-demetrios-da-izberete", blogLabel: "Συγκρίνετε τις τέσσερις συλλογές →" },
    platinum: { heading: "Πολυτελή νυφικά Demetrios Platinum", price: "2.500 – 4.000 €", text: "Η Demetrios Platinum είναι η αποκλειστική σειρά για νύφες που δεν κάνουν συμβιβασμούς. Κρύσταλλα Swarovski τοποθετημένα στο χέρι, πέρλες και πολυτελείς ευρωπαϊκές δαντέλες. Κάθε νυφικό απαιτεί πάνω από 200 ώρες χειροποίητης δουλειάς.", blogSlug: "koya-kolektsia-demetrios-da-izberete", blogLabel: "Συγκρίνετε τις τέσσερις συλλογές →" },
    destination: { heading: "Νυφικά Destination Romance", price: "1.200 – 2.000 €", text: "Η Destination Romance δημιουργήθηκε για γάμους σε προορισμό — στην παραλία, σε κήπο ή σε εξωτερικό χώρο. Ελαφριά υφάσματα, κοντές ουρές και boho αισθητική. Άνετα και όμορφα νυφικά που ταξιδεύουν εύκολα.", blogSlug: "bulchinski-rokli-tendentsii-2027", blogLabel: "Τάσεις νυφικών 2027 →" },
    evening: { heading: "Βραδινά και επίσημα φορέματα στη Σόφια", price: "κατόπιν ερώτησης", text: "Εκτός από νυφικά, η Areti προσφέρει επίσημα βραδινά φορέματα για ξεχωριστές περιστάσεις — χορό αποφοίτησης, γάμο ως καλεσμένη, βάφτιση ή κοκτέιλ. Μεγάλη ποικιλία σε σιλουέτες, χρώματα και υφάσματα. Κλείστε ραντεβού και η στυλίστριά μας θα σας βοηθήσει να βρείτε το ιδανικό φόρεμα." },
  },
};

function SubCollectionSeo({ lang, setRoute, colId }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const info = (SUB_COLLECTION_SEO[lang] || SUB_COLLECTION_SEO.bg)[colId];
  if (!info) return null;
  const count = DRESSES.filter(d => d.collection === colId).length;

  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px 0" }}>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {info.heading}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 16 }}>{info.text}</p>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 24, fontSize: 14, color: "var(--ink-mute)" }}>
        <span>{T(`${count} модела в салона`, `${count} styles in store`, `${count} μοντέλα στο κατάστημα`)}</span>
        <span>{T(`Цени: ${info.price}`, `Prices: ${info.price}`, `Τιμές: ${info.price}`)}</span>
        <span>{T("Проба и безплатна корекция", "Fitting & free alteration", "Δοκιμή και δωρεάν μεταποίηση")}</span>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {T("Запази проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
        </button>
        <button className="btn" onClick={() => setRoute("collection")}>
          {T("Всички колекции", "All collections", "Όλες οι συλλογές")}
        </button>
      </div>
      {info.blogSlug && (
        <div style={{ marginTop: 16, fontSize: 14 }}>
          <a href={blogHref(info.blogSlug, lang)} onClick={e => { e.preventDefault(); setRoute(`blog/${info.blogSlug}`); }} style={{ color: "var(--ink-soft)" }}>
            {info.blogLabel}
          </a>
        </div>
      )}
    </section>
  );
}

// Silhouette landing pages — /collection/silueti/<slug>. Target long-tail
// queries ("булчинска рокля русалка/принцеса/А-силует") with existing stock.
// Slugs kept in sync with SILHOUETTE_IDS in router.js.
const SILHOUETTE_PAGES = {
  rusalka: {
    bg: "Русалка", en: "Mermaid", el: "γοργόνα",
    h1_bg: "Булчински рокли русалка", h1_en: "Mermaid Wedding Dresses", h1_el: "Νυφικά γοργόνα",
    intro_bg: "Булчинската рокля тип русалка приляга плътно по тялото от бюста до коляното, след което се разширява във фина пола. Силуетът подчертава извивките и е идеален за булки, които искат чувствена, драматична визия. В Арети предлагаме оригинални модели Demetrios с този силует.",
    intro_en: "A mermaid wedding dress fits closely from the bust to the knee, then flares into a dramatic skirt. The silhouette accentuates the curves and suits brides who want a sensual, striking look. Areti offers original Demetrios mermaid gowns in Sofia.",
    intro_el: "Το νυφικό γοργόνα εφαρμόζει στενά από το μπούστο ως το γόνατο και ανοίγει σε μια δραματική φούστα. Η σιλουέτα τονίζει τις καμπύλες και ταιριάζει σε νύφες που θέλουν μια αισθησιακή, εντυπωσιακή εμφάνιση. Η Areti προσφέρει αυθεντικά νυφικά γοργόνα Demetrios στη Σόφια.",
    meta_bg: "Булчински рокли русалка в София — прилепнал силует, който подчертава извивките. Оригинални модели Demetrios, цени от 1 000 €.",
    meta_en: "Mermaid wedding dresses in Sofia — a fitted silhouette that accentuates the curves. Original Demetrios styles from €1,000.",
    meta_el: "Νυφικά γοργόνα στη Σόφια — εφαρμοστή σιλουέτα που τονίζει τις καμπύλες. Αυθεντικά μοντέλα Demetrios, τιμές από 1.000 €.",
  },
  printsesa: {
    bg: "Принцеса", en: "Ball gown", el: "πριγκίπισσα",
    h1_bg: "Булчински рокли принцеса", h1_en: "Ball Gown Wedding Dresses", h1_el: "Νυφικά πριγκίπισσα",
    intro_bg: "Булчинската рокля тип принцеса има прилепнал корсет и обемна пола, която създава класическа, приказна визия. Този силует е сред най-желаните за традиционни сватби и подхожда на почти всяка фигура. Разгледайте оригиналните модели принцеса на Demetrios в салон Арети, София.",
    intro_en: "A princess (ball gown) wedding dress pairs a fitted bodice with a full skirt for a classic, fairy-tale look. It is one of the most requested silhouettes for traditional weddings and flatters almost every body type. Explore original Demetrios ball gowns at Areti, Sofia.",
    intro_el: "Το νυφικό πριγκίπισσα συνδυάζει εφαρμοστό μπούστο με πλούσια φούστα για μια κλασική, παραμυθένια εμφάνιση. Είναι από τις πιο περιζήτητες σιλουέτες για παραδοσιακούς γάμους και κολακεύει σχεδόν κάθε σωματότυπο. Ανακαλύψτε τα αυθεντικά μπαλ γκάουν της Demetrios στην Areti, Σόφια.",
    meta_bg: "Булчински рокли принцеса в София — корсет и обемна пола за класическа визия. Оригинални модели Demetrios, цени от 1 000 €.",
    meta_en: "Princess ball gown wedding dresses in Sofia — fitted bodice, full skirt, classic look. Original Demetrios styles from €1,000.",
    meta_el: "Νυφικά πριγκίπισσα στη Σόφια — εφαρμοστό μπούστο και πλούσια φούστα για κλασική εμφάνιση. Αυθεντικά μοντέλα Demetrios, από 1.000 €.",
  },
  "a-siluet": {
    bg: "А-силует", en: "A-line", el: "γραμμή Α",
    h1_bg: "Булчински рокли А-силует", h1_en: "A-Line Wedding Dresses", h1_el: "Νυφικά γραμμή Α",
    intro_bg: "Булчинската рокля с А-силует е прилепнала в горната част и плавно се разширява от талията надолу, оформяйки буквата „А“. Това е най-универсалният силует — балансиран, елегантен и ласкав за всяка фигура. В Арети това е най-голямата ни група модели Demetrios.",
    intro_en: "An A-line wedding dress is fitted through the top and flows out gently from the waist, forming an “A” shape. It is the most versatile silhouette — balanced, elegant and flattering on every body type. It is our largest group of Demetrios styles at Areti.",
    intro_el: "Το νυφικό γραμμή Α είναι εφαρμοστό στο πάνω μέρος και ανοίγει απαλά από τη μέση, σχηματίζοντας το γράμμα «Α». Είναι η πιο ευέλικτη σιλουέτα — ισορροπημένη, κομψή και κολακευτική για κάθε σωματότυπο. Είναι η μεγαλύτερη ομάδα μοντέλων Demetrios στην Areti.",
    meta_bg: "Булчински рокли А-силует в София — най-универсалната кройка, ласкава за всяка фигура. Оригинални модели Demetrios, цени от 1 000 €.",
    meta_en: "A-line wedding dresses in Sofia — the most versatile cut, flattering on every figure. Original Demetrios styles from €1,000.",
    meta_el: "Νυφικά γραμμή Α στη Σόφια — η πιο ευέλικτη κοπή, κολακευτική για κάθε σιλουέτα. Αυθεντικά μοντέλα Demetrios, από 1.000 €.",
  },
};

function SilhouetteSeo({ lang, setRoute, goSilhouette, slug, count }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const data = SILHOUETTE_PAGES[slug];
  if (!data) return null;
  const others = Object.entries(SILHOUETTE_PAGES).filter(([s]) => s !== slug);
  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px 0" }}>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {T(`Защо да изберете рокля ${data.bg.toLowerCase()}?`, `Why choose a ${data.en.toLowerCase()} dress?`, `Γιατί να επιλέξετε νυφικό ${data.el};`)}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 16 }}>
        {T(data.intro_bg, data.intro_en, data.intro_el || data.intro_en)}
      </p>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 24, fontSize: 14, color: "var(--ink-mute)" }}>
        <span>{count} {T("модела в салона", "styles in store", "μοντέλα στο κατάστημα")}</span>
        <span>{T("Цени от 1 000 €", "Prices from €1,000", "Τιμές από 1.000 €")}</span>
        <span>{T("Оригинални Demetrios", "Original Demetrios", "Αυθεντικά Demetrios")}</span>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {T("Запази проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
        </button>
        <button className="btn" onClick={() => setRoute("collection")}>
          {T("Всички булчински рокли", "All wedding dresses", "Όλα τα νυφικά")}
        </button>
      </div>
      <div style={{ fontSize: 14, color: "var(--ink-soft)" }}>
        <strong>{T("Други силуети:", "Other silhouettes:", "Άλλες σιλουέτες:")}</strong>{" "}
        {others.map(([s, d], i) => (
          <span key={s}>
            <a href={withLang(`/collection/silueti/${s}`, lang)} onClick={(e) => { e.preventDefault(); goSilhouette && goSilhouette(s); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
              {T(d.h1_bg, d.h1_en, d.h1_el || d.h1_en)}
            </a>{i < others.length - 1 ? " · " : ""}
          </span>
        ))}
      </div>
    </section>
  );
}


// -----------------------------------------------------------------------------
//  Season landing page — /collection/2027. Exists BEFORE the dresses do: the
//  query "булчински рокли 2027" starts in October and the page needs a few
//  weeks in the index to rank for it. Dresses opt in with `season: '2027'` in
//  data.js; until any do, the grid shows the newest current styles under a
//  "докато пристигат" heading instead of an empty list.
// -----------------------------------------------------------------------------
export const SEASON_ID = "2027";
export const isSeasonDress = (d) => d.season === SEASON_ID;

const SEASON_2027 = {
  h1_bg: <>Булчински рокли <em>2027</em> — новата колекция Demetrios</>,
  h1_en: <>Wedding Dresses <em>2027</em> — the new Demetrios collection</>,
  title_bg: (n) => n ? `Булчински рокли 2027 — ${n} нови модела Demetrios в София | Арети` : "Булчински рокли 2027 — новата колекция Demetrios в София | Арети",
  title_en: (n) => n ? `Wedding Dresses 2027 — ${n} new Demetrios styles in Sofia | Areti` : "Wedding Dresses 2027 — new Demetrios collection in Sofia | Areti",
  title_el: (n) => n ? `Νυφικά 2027 — ${n} νέα μοντέλα Demetrios στη Σόφια | Areti` : "Νυφικά 2027 — η νέα συλλογή Demetrios στη Σόφια | Areti",
  meta_bg: "Булчински рокли 2027 в София — новата колекция Demetrios пристига в салон Арети в края на септември. Първи проби по предварителен час, цени от 1 000 €.",
  meta_en: "Wedding dresses 2027 in Sofia — the new Demetrios collection arrives at Areti in late September. First fittings by appointment, prices from €1,000.",
  meta_el: "Νυφικά 2027 στη Σόφια — η νέα συλλογή Demetrios φτάνει στην Areti τέλη Σεπτεμβρίου. Πρώτες πρόβες με ραντεβού, τιμές από 1.000 €.",
  h1_el: <>Νυφικά <em>2027</em> — η νέα συλλογή Demetrios</>,
  intro_el: "Η συλλογή 2027 της Demetrios φτάνει στην Areti τέλη Σεπτεμβρίου 2026. Τα πρώτα μοντέλα της νέας σεζόν δοκιμάζονται στο κατάστημά μας στο Λόζενετς πριν εμφανιστούν οπουδήποτε αλλού στη Βουλγαρία. Κάθε φόρεμα προστίθεται σε αυτή τη σελίδα την ημέρα που φτάνει.",
  notice_el: "Τα πρώτα νυφικά της συλλογής 2027 φτάνουν έως τέλη Σεπτεμβρίου. Κλείστε ραντεβού για πρώτη πρόβα — θα σας δείξουμε τα νέα μοντέλα την εβδομάδα που θα φτάσουν.",
  intro_bg: "Колекция 2027 на Demetrios пристига в Арети в края на септември 2026 г. Първите модели от новия сезон се пробват на живо в салона в Лозенец, преди да се появят другаде в България. Добавяме всяка рокля на тази страница в деня, в който влезе в салона.",
  intro_en: "The Demetrios 2027 collection arrives at Areti in late September 2026. The first styles of the new season can be tried on in our Lozenets salon before they appear anywhere else in Bulgaria. Every gown is added to this page the day it reaches the salon.",
  waiting_bg: "Докато пристигат — най-новите модели в салона",
  waiting_en: "While they arrive — the newest styles in the salon",
  notice_bg: "Първите рокли от колекция 2027 пристигат до края на септември. Запазете час за първа проба — ще ви покажем новите модели още в седмицата на пристигането им.",
  notice_en: "The first 2027 gowns arrive by the end of September. Book a first-look fitting — we will show you the new styles the week they arrive.",
};

const SEASON_FAQ = {
  bg: [
    { q: "Кога пристига колекция 2027 в Арети?", a: "Първите модели пристигат в салона до края на септември 2026 г. Добавяме всяка рокля на тази страница в деня, в който влезе в салона — списъкът тук е актуалният." },
    { q: "Мога ли да пробвам новите модели преди всички?", a: "Да. Запазете час за проба и отбележете, че искате да видите колекция 2027 — ще ви покажем новите рокли през първата седмица след пристигането им." },
    { q: "Колко струват булчинските рокли от колекция 2027?", a: "Цените следват колекциите на Demetrios: Cosmobella от 1 000 €, Demetrios от 1 500 €, Platinum от 2 500 €. Точната цена на всеки модел ще научите при пробата." },
    { q: "Сватбата ми е през лятото на 2027 г. — кога да поръчам?", a: "Ако роклята не е на склад, поръчката от Demetrios отнема 3–4 месеца, плюс 1–2 месеца за корекции. За сватба през май–септември 2027 г. най-спокойно е да изберете до януари–февруари." },
  ],
  en: [
    { q: "When does the 2027 collection arrive at Areti?", a: "The first styles reach the salon by the end of September 2026. Each gown is added to this page the day it arrives — the list here is the current one." },
    { q: "Can I try the new styles before anyone else?", a: "Yes. Book a fitting and mention you want to see the 2027 collection — we will show you the new gowns in the first week after they arrive." },
    { q: "How much do the 2027 wedding dresses cost?", a: "Prices follow the Demetrios collections: Cosmobella from €1,000, Demetrios from €1,500, Platinum from €2,500. You will get the exact price of each style at your fitting." },
    { q: "My wedding is in summer 2027 — when should I order?", a: "If the gown is not in stock, a Demetrios order takes 3–4 months, plus 1–2 months for alterations. For a May–September 2027 wedding, choosing by January–February is the comfortable timeline." },
  ],
};

function SeasonSeo({ lang, setRoute, count }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const [faqOpen, setFaqOpen] = useState({});
  const isPrerender = typeof window !== 'undefined' && window.__PRERENDER__;
  const faq = SEASON_FAQ[isBg ? "bg" : "en"];
  return (
    <section className="season-seo">
      <div className="season-eyebrow">{isBg ? "Колекция 2027 · Demetrios" : "2027 Collection · Demetrios"}</div>

      <div className="season-stats">
        <div className="season-stat">
          <span className="s-num">{count || "—"}</span>
          <span className="s-label">{isBg ? "нови модела в салона" : "new styles in store"}</span>
        </div>
        <div className="season-stat">
          <span className="s-num">{isBg ? "от 1 000 €" : "from €1,000"}</span>
          <span className="s-label">{isBg ? "начална цена" : "starting price"}</span>
        </div>
        <div className="season-stat">
          <span className="s-num">1992</span>
          <span className="s-label">{isBg ? "официален представител" : "official representative"}</span>
        </div>
      </div>

      <div className="season-block">
        <div className="season-kicker">{isBg ? "Новият сезон" : "The new season"}</div>
        <h2>{isBg ? "Какво носи новият сезон" : "What the new season brings"}</h2>
        <p>
          {isBg
            ? "Demetrios представя нова колекция всяка есен, а Арети — официалният представител за България от 1992 г. — избира моделите, които влизат в салона в София. Кои точно рокли ще пристигнат, решаваме, когато видим колекцията на живо, затова тази страница се обновява с всяка нова доставка, вместо да обещава предварително. Постоянното е друго: трите силуета, с които работим — А-силует, русалка и принцеса, — оригиналните материи на Demetrios и корекциите в собственото ни ателие."
            : "Demetrios presents a new collection every autumn, and Areti — the official representative for Bulgaria since 1992 — selects the styles that come to the Sofia salon. Which gowns arrive is decided when we see the collection in person, so this page is updated with each delivery rather than promising in advance. What stays constant: the three silhouettes we work with — A-line, mermaid and ball gown — original Demetrios fabrics, and alterations in our own atelier."}
        </p>
      </div>

      <div className="season-rule" />

      <div className="season-block">
        <div className="season-kicker">{isBg ? "Планиране" : "Planning"}</div>
        <h2>{isBg ? "Кога да изберете рокля за сватба през 2027 г." : "When to choose a dress for a 2027 wedding"}</h2>
        <p>
          {isBg
            ? "Идеалното начало е 6 до 9 месеца преди сватбата. Ако избраният модел е на склад, го взимате след корекциите — 1–2 седмици. Ако се поръчва от Demetrios, доставката отнема 3–4 месеца и следват пробни срещи за корекции. За сватба през лятото на 2027 г. това означава избор до януари–февруари; за есенна сватба — до април. Цените остават по колекции: от 1 000 € за Cosmobella до 4 000 € за Platinum."
            : "The ideal start is 6 to 9 months before the wedding. If the style you choose is in stock, you take it after alterations — 1–2 weeks. If it is ordered from Demetrios, delivery takes 3–4 months, followed by fitting sessions for alterations. For a summer 2027 wedding that means choosing by January–February; for an autumn wedding, by April. Prices stay by collection: from €1,000 for Cosmobella to €4,000 for Platinum."}
        </p>
      </div>

      <div className="season-cta">
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {isBg ? "Запази първа проба →" : "Book a first-look fitting →"}
        </button>
        <a className="btn" href={withLang("/collection", lang)} onClick={(e) => { e.preventDefault(); setRoute("collection"); }}>
          {T("Всички булчински рокли", "All wedding dresses", "Όλα τα νυφικά")}
        </a>
      </div>

      <h2 className="season-faq-head">
        {T("Често задавани въпроси", "Frequently asked questions", "Συχνές ερωτήσεις")}
      </h2>
      <div className="collection-faq">
        {faq.map(({ q, a }, i) => (
          <details key={q} open={isPrerender || !!faqOpen[i]} onToggle={(e) => { const isOpen = e.currentTarget?.open ?? e.target?.open ?? false; setFaqOpen(o => ({ ...o, [i]: isOpen })); }}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
//  Evening / prom SEO content — only rendered on /collection/evening.
//  CollectionSeoContent covers the bridal hub, but the evening collection had
//  just its intro paragraph (~430 words total) while ranking for a cluster with
//  300+ monthly impressions and a weak CTR: "бална рокля" (singular — 161
//  impressions at ~1%), "официални рокли софия", "абитуриентски рокли".
//  The copy below deliberately uses BOTH the singular and plural forms, which
//  the plural-only headings never matched.
// -----------------------------------------------------------------------------
const EVENING_FAQ = {
  bg: [
    { q: "Колко струва бална рокля в София?", a: "Цените на балните и абитуриентските рокли в Арети зависят от модела и изработката — попитайте при запазване на час, тъй като наличностите се сменят всеки сезон. В цената влизат консултация със стилист и проба без ограничение в броя модели." },
    { q: "Кога да си избера абитуриентска рокля?", a: "Препоръчваме 3–4 месеца преди бала. Най-желаните модели и размери се изчерпват първи, а за корекции по фигурата трябват още 1–2 седмици. За балове през май–юни най-спокойно е да дойдете през февруари." },
    { q: "Каква бална рокля отива на фигурата ми?", a: "А-силуетът е универсален и ласкае почти всяка фигура. Русалката подчертава извивките и е за тези, които искат по-смела визия. Принцесата акцентира талията и създава обем. Най-добре е да пробвате и трите на живо — разликата се усеща веднага." },
    { q: "Правите ли корекции на официалните рокли?", a: "Да — корекциите се извършват в ателието на място, от същата шивачка, която работи по булчинските рокли. Скъсяване, стесняване или промяна на презрамките отнемат 1–2 седмици." },
    { q: "Подходящи ли са роклите за сватба като гостенка?", a: "Да. Голяма част от вечерната колекция е подходяща за сватба като гостенка, кръщене или официална вечеря — по-дискретни цветове и кройки, които не конкурират булката." },
  ],
  en: [
    { q: "How much does a prom dress cost in Sofia?", a: "Prices for prom and evening dresses at Areti depend on the style and craftsmanship — ask when booking, as stock changes each season. Every price includes a stylist consultation and unlimited try-ons." },
    { q: "When should I choose my prom dress?", a: "We recommend 3–4 months before the ball. The most popular styles and sizes go first, and alterations need another 1–2 weeks. For May–June proms, February is the comfortable time to come in." },
    { q: "Which evening dress suits my figure?", a: "The A-line is universal and flatters almost every figure. The mermaid accentuates curves for a bolder look. The ball gown emphasises the waist and adds volume. Trying all three in person is the fastest way to tell." },
    { q: "Do you alter evening dresses?", a: "Yes — alterations are done in our own atelier by the same seamstress who works on the bridal gowns. Shortening, taking in or adjusting straps takes 1–2 weeks." },
    { q: "Are these dresses suitable as a wedding guest?", a: "Yes. Much of the evening collection works for weddings as a guest, christenings or formal dinners — more discreet colours and cuts that never compete with the bride." },
  ],
  el: [
    { q: "Πόσο κοστίζει ένα βραδινό φόρεμα στη Σόφια;", a: "Οι τιμές των βραδινών και επίσημων φορεμάτων στην Areti εξαρτώνται από το μοντέλο και την κατασκευή — ρωτήστε κατά την κράτηση, καθώς τα διαθέσιμα αλλάζουν κάθε σεζόν. Κάθε τιμή περιλαμβάνει συμβουλευτική με στυλίστρια και απεριόριστες δοκιμές." },
    { q: "Πότε να επιλέξω φόρεμα για χορό αποφοίτησης;", a: "Προτείνουμε 3–4 μήνες πριν από τον χορό. Τα πιο περιζήτητα μοντέλα και μεγέθη φεύγουν πρώτα, και οι μεταποιήσεις χρειάζονται άλλες 1–2 εβδομάδες. Για χορούς τον Μάιο–Ιούνιο, ο Φεβρουάριος είναι η άνετη στιγμή να έρθετε." },
    { q: "Ποιο βραδινό φόρεμα ταιριάζει στη σιλουέτα μου;", a: "Η γραμμή Α είναι η πιο ευέλικτη και κολακεύει σχεδόν κάθε σωματότυπο. Η γοργόνα τονίζει τις καμπύλες για πιο τολμηρή εμφάνιση. Η πριγκίπισσα τονίζει τη μέση και δίνει όγκο. Ο πιο γρήγορος τρόπος να το καταλάβετε είναι να δοκιμάσετε και τις τρεις." },
    { q: "Κάνετε μεταποιήσεις στα βραδινά φορέματα;", a: "Ναι — οι μεταποιήσεις γίνονται στο δικό μας εργαστήριο, από την ίδια μοδίστρα που δουλεύει τα νυφικά. Κόντεμα, στένεμα ή αλλαγή στις τιράντες διαρκούν 1–2 εβδομάδες." },
    { q: "Είναι κατάλληλα τα φορέματα για καλεσμένη σε γάμο;", a: "Ναι. Μεγάλο μέρος της βραδινής συλλογής ταιριάζει για καλεσμένη σε γάμο, βάφτιση ή επίσημο δείπνο — πιο διακριτικά χρώματα και κοψίματα που δεν ανταγωνίζονται τη νύφη." },
  ],
};

function EveningSeoContent({ lang, setRoute }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const [faqOpen, setFaqOpen] = useState({});
  const isPrerender = typeof window !== 'undefined' && window.__PRERENDER__;
  const faq = EVENING_FAQ[lang] || EVENING_FAQ.en;

  const occasions = lang === "el" ? [
    { t: "Χορός αποφοίτησης", d: "Η πιο φωτογραφημένη βραδιά της σχολικής ζωής. Ένα μακρύ φόρεμα με εντυπωσιακή πλάτη ή ντεκολτέ — μια εμφάνιση που θα βλέπετε στις φωτογραφίες για χρόνια." },
    { t: "Καλεσμένη σε γάμο", d: "Ένα επίσημο φόρεμα σε πιο διακριτικό χρώμα, που δείχνει γιορτινό χωρίς να ανταγωνίζεται τη νύφη." },
    { t: "Βάφτιση ή οικογενειακή γιορτή", d: "Ένα κομψό, πιο συγκρατημένο κόψιμο, άνετο για μια μεγάλη μέρα με τους δικούς σας." },
    { t: "Κοκτέιλ και εταιρικές εκδηλώσεις", d: "Ένα πιο κοντό ή ίσιο φόρεμα με καθαρή γραμμή — επίσημο, αλλά όχι τελετουργικό." },
  ] : isBg ? [
    { t: "Абитуриентски бал", d: "Най-снимания ден от гимназията. Дълга бална рокля с ефектен гръб или деколте — визия, която ще гледате на снимките години напред." },
    { t: "Сватба като гостенка", d: "Официална рокля в по-дискретен цвят, която изглежда празнично, без да конкурира булката." },
    { t: "Кръщене и семеен празник", d: "Елегантна, по-сдържана кройка, удобна за цял ден сред близките." },
    { t: "Коктейл и корпоративно събитие", d: "По-къса или права рокля с чист силует — официална, но не тържествена." },
  ] : [
    { t: "Prom night", d: "The most photographed evening of school. A long gown with a striking back or neckline — a look you will be seeing in photos for years." },
    { t: "Wedding guest", d: "A formal dress in a discreet colour that feels celebratory without competing with the bride." },
    { t: "Christening or family celebration", d: "An elegant, more restrained cut that stays comfortable through a long day." },
    { t: "Cocktail and corporate events", d: "A shorter or column dress with a clean silhouette — formal, but not ceremonial." },
  ];

  return (
    <section className="collection-seo seo-ed">
      <div className="seo-ed-block">
        <div className="seo-ed-kicker">{T("Съвети", "Advice", "Συμβουλές")}</div>
        <h2 className="seo-ed-h">{T("Как да изберете бална рокля", "How to choose an evening dress", "Πώς να επιλέξετε βραδινό φόρεμα")}</h2>
        <p className="seo-ed-p">
          {T("Изборът на бална рокля започва от силуета, а не от цвета. А-силуетът е най-универсален и ласкае почти всяка фигура; русалката подчертава извивките; принцесата акцентира талията и създава обем. След това идват тъканта и детайлите — сатенът изглежда по-плътен и структуриран, тюлът с мъниста улавя светлината, дантелата придава мекота. В салона можете да пробвате неограничен брой модели, а корекциите се правят на място в ателието.", "Choosing an evening dress starts with the silhouette, not the colour. The A-line is the most universal and flatters almost every figure; the mermaid accentuates curves; the ball gown emphasises the waist and adds volume. Fabric and detail come next — satin reads denser and more structured, beaded tulle catches the light, lace softens the line. You can try on as many styles as you like, and alterations happen in our own atelier.", "Η επιλογή βραδινού φορέματος ξεκινά από τη σιλουέτα, όχι από το χρώμα. Η γραμμή Α είναι η πιο ευέλικτη και κολακεύει σχεδόν κάθε σωματότυπο· η γοργόνα τονίζει τις καμπύλες· η πριγκίπισσα τονίζει τη μέση και δίνει όγκο. Το ύφασμα δίνει τη διάθεση: το σατέν και το μικάντο δείχνουν ακριβά και φωτογραφίζονται υπέροχα, ενώ το τούλι και το σιφόν είναι ελαφριά και άνετα για χορό. Κλείστε ραντεβού και δοκιμάστε τις διαφορετικές σιλουέτες από κοντά — η διαφορά φαίνεται από την πρώτη ματιά στον καθρέφτη.")}
        </p>
      </div>

      <div className="seo-ed-rule" />

      <div className="seo-ed-block">
        <div className="seo-ed-kicker">{T("Сезон 2027", "2027 season", "Σεζόν 2027")}</div>
        <h2 className="seo-ed-h">{T("Тенденции при балните рокли 2027", "Ball & prom dress trends 2027", "Τάσεις στα φορέματα χορού 2027")}</h2>
        <p className="seo-ed-p">
          {T("За сезон 2027 балните рокли залагат на наситени цветове — изумрудено, виолетово, бордо и тъмносиньо изглеждат скъпо на снимка и подхождат на повечето тенове. Силуетите са два водещи: ефектната русалка за по-смела визия и чистата А-линия с баска талия за елегантна, универсална линия. При материите блести тюлът с мъниста, а структурното сатен и микадо дават модерна, изчистена визия. Разгледайте актуалните бални и абитуриентски рокли 2027 по-долу и ги пробвайте на място в София.", "For the 2027 season, ball and prom dresses lean into rich colours — emerald, violet, burgundy and navy read expensive in photos and suit most skin tones. Two silhouettes lead: the striking mermaid for a bolder look and the clean A-line with a basque waist for an elegant, versatile line. In fabrics, beaded tulle shines, while structured satin and mikado give a modern, clean look. Browse the current 2027 ball and prom dresses below and try them on in Sofia.", "Για τη σεζόν 2027, τα φορέματα χορού και αποφοίτησης στρέφονται σε πλούσια χρώματα — σμαραγδί, βιολετί, μπορντό και μπλε navy δείχνουν ακριβά στις φωτογραφίες και ταιριάζουν στους περισσότερους τόνους δέρματος. Δύο σιλουέτες πρωταγωνιστούν: η εντυπωσιακή γοργόνα για πιο τολμηρή εμφάνιση και η κλασική γραμμή Α για άνεση και κομψότητα. Οι λεπτομέρειες κάνουν τη διαφορά — λάμψη, ανοιχτή πλάτη, σκίσιμο στη φούστα.")}
        </p>
      </div>

      <div className="seo-ed-block">
        <div className="seo-ed-kicker">{T("Поводи", "Occasions", "Περιστάσεις")}</div>
        <h2 className="seo-ed-h">{T("За какви поводи", "For which occasions", "Για ποιες περιστάσεις")}</h2>
        <div className="seo-ed-cards">
          {occasions.map(o => (
            <div key={o.t} className="seo-ed-card">
              <h3>{o.t}</h3>
              <p>{o.d}</p>
            </div>
          ))}
        </div>
        <p className="seo-ed-note">
          {T("Търсите булчинска, а не официална рокля? ", "Looking for a wedding dress rather than a formal one? ", "Ψάχνετε νυφικό και όχι επίσημο φόρεμα; ")}
          <a href={T("/collection", "/en/collection", "/el/collection")} onClick={(e) => { e.preventDefault(); setRoute("collection"); }}>
            {T("Вижте булчинската колекция →", "See the bridal collection →", "Δείτε τη συλλογή νυφικών →")}
          </a>
          {T(" Или направете ", " Or take the ", " Ή κάντε το ")}
          <a href={T("/kviz", "/en/kviz", "/el/kviz")} onClick={(e) => { e.preventDefault(); setRoute("quiz"); }}>
            {T("безплатния тест за силует →", "free silhouette quiz →", "δωρεάν τεστ σιλουέτας →")}
          </a>
        </p>
        {lang !== "el" && (<>
        <p className="seo-ed-note">
          {isBg ? "Наръчници: " : "Guides: "}
          <a href={blogHref("abiturientski-balni-rokli-sofia", lang)}>{isBg ? "как да изберете абитуриентска рокля" : "how to choose a prom dress"}</a>
          {" · "}
          <a href={blogHref("balna-roklia-spored-figurata", lang)}>{isBg ? "бална рокля според фигурата" : "a ball gown for your figure"}</a>
          {" · "}
          <a href={blogHref("rokli-za-svatba-gost-maykata-na-bulkata", lang)}>{isBg ? "рокли за сватба — за гостенки и майката на булката" : "wedding guest & mother of the bride dresses"}</a>
        </p>
        <p className="seo-ed-note">
          {isBg ? "Мислите за официална рокля под наем? Вижте честното сравнение: " : "Thinking about renting a formal dress? See the honest comparison: "}
          <a href={withLang("/blog/ofitsialni-balni-rokli-pod-naem-sofia", lang)} onClick={(e) => { e.preventDefault(); setRoute("blog/ofitsialni-balni-rokli-pod-naem-sofia"); }}>
            {isBg ? "официални рокли под наем или покупка →" : "formal dresses to rent or buy →"}
          </a>
        </p>
        </>)}
      </div>

      <h2 className="seo-ed-faq-head">
        {T("Често задавани въпроси", "Frequently asked questions", "Συχνές ερωτήσεις")}
      </h2>
      <div className="collection-faq">
        {faq.map(({ q, a }, i) => (
          <details key={q} open={isPrerender || !!faqOpen[i]} onToggle={(e) => { const isOpen = e.currentTarget?.open ?? e.target?.open ?? false; setFaqOpen(o => ({ ...o, [i]: isOpen })); }}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
//  Material landing pages — /collection/materii/<slug>. Target real fabric
//  queries with no existing page ("булчинска рокля дантела/сатен/тюл/микадо").
//  A dress's `fabric` string is a free-text, multi-value field, so a gown can
//  legitimately appear on more than one material page. Slugs kept in sync with
//  MATERIAL_IDS in router.js.
// -----------------------------------------------------------------------------
export const MATERIAL_MATCH = {
  dantela: /lace|дантел/i,
  tyul:    /tulle|тюл/i,
  saten:   /satin|charmeuse|сатен|шармюз/i,
  mikado:  /mikado|микадо/i,
};
// Silhouette hubs are bridal pages too ("Булчински рокли русалка"): the evening
// collection carries the same silhouette values but must not populate them.
export const isBridalSilhouette = (d, sil) => d.collection !== 'evening' && d.silhouette === sil;
// Fabric hubs are bridal pages ("Булчински рокли от сатен"), so evening wear
// never qualifies however its fabric is spelled.
export const dressHasMaterial = (d, slug) => d.collection !== 'evening' && (MATERIAL_MATCH[slug]?.test(d.fabric || '') || false);

const MATERIAL_PAGES = {
  dantela: {
    bg: "дантела", en: "lace", el: "δαντέλα",
    h1_bg: "Булчински рокли с дантела", h1_en: "Lace Wedding Dresses", h1_el: "Νυφικά με δαντέλα",
    intro_bg: "Дантелата е най-романтичната материя за булчинска рокля — смекчава линията, добавя дълбочина и текстура и изглежда еднакво добре на класическа и на модерна визия. В Арети предлагаме оригинални модели Demetrios с фина, ръчно бродирана и 3D дантела, често съчетана с тюл или сатен.",
    intro_en: "Lace is the most romantic fabric for a wedding dress — it softens the line, adds depth and texture, and looks equally at home on a classic or a modern gown. Areti offers original Demetrios styles in delicate, hand-embroidered and 3D lace, often paired with tulle or satin.",
    intro_el: "Η δαντέλα είναι το πιο ρομαντικό ύφασμα για νυφικό — απαλύνει τη γραμμή, προσθέτει βάθος και υφή και ταιριάζει εξίσου σε κλασικό και σε μοντέρνο φόρεμα. Η Areti προσφέρει αυθεντικά μοντέλα Demetrios σε λεπτή, κεντημένη στο χέρι και 3D δαντέλα, συχνά σε συνδυασμό με τούλι ή σατέν.",
    meta_bg: "Булчински рокли с дантела в София — фина, бродирана и 3D дантела. Оригинални модели Demetrios, цени от 1 000 €. Проба по час в Арети.",
    meta_en: "Lace wedding dresses in Sofia — delicate, embroidered and 3D lace. Original Demetrios styles from €1,000. Fittings at Areti.",
    meta_el: "Νυφικά με δαντέλα στη Σόφια — λεπτή, κεντημένη και 3D δαντέλα. Αυθεντικά μοντέλα Demetrios, από 1.000 €. Πρόβα με ραντεβού στην Areti.",
  },
  tyul: {
    bg: "тюл", en: "tulle", el: "τούλι",
    h1_bg: "Булчински рокли от тюл", h1_en: "Tulle Wedding Dresses", h1_el: "Νυφικά από τούλι",
    intro_bg: "Тюлът дава на роклята лекота и обем без тежест — затова е сред най-обичаните материи за булчинска рокля. Блестящият тюл и тюлът с мъниста улавят светлината и са особено ефектни на снимка. В Арети имаме широк избор оригинални модели Demetrios от тюл, във всички силуети.",
    intro_en: "Tulle gives a gown lightness and volume without weight — which is why it is one of the best-loved bridal fabrics. Sparkling tulle and beaded tulle catch the light and are especially striking in photographs. Areti carries a wide choice of original Demetrios tulle gowns across every silhouette.",
    intro_el: "Το τούλι δίνει στο φόρεμα ελαφρότητα και όγκο χωρίς βάρος — γι’ αυτό είναι από τα πιο αγαπημένα νυφικά υφάσματα. Το αστραφτερό τούλι και το τούλι με χάντρες πιάνουν το φως και είναι ιδιαίτερα εντυπωσιακά στις φωτογραφίες. Η Areti διαθέτει μεγάλη ποικιλία αυθεντικών νυφικών Demetrios από τούλι σε κάθε σιλουέτα.",
    meta_bg: "Булчински рокли от тюл в София — блестящ тюл и тюл с мъниста, лек и обемен силует. Оригинални модели Demetrios, цени от 1 000 €. Проба в Арети.",
    meta_en: "Tulle wedding dresses in Sofia — sparkling and beaded tulle, light and voluminous. Original Demetrios styles from €1,000. Fittings at Areti.",
    meta_el: "Νυφικά από τούλι στη Σόφια — αστραφτερό τούλι και τούλι με χάντρες, ελαφριά σιλουέτα. Αυθεντικά μοντέλα Demetrios, από 1.000 €.",
  },
  saten: {
    bg: "сатен", en: "satin", el: "σατέν",
    h1_bg: "Булчински рокли от сатен", h1_en: "Satin Wedding Dresses", h1_el: "Νυφικά από σατέν",
    intro_bg: "Сатенът е плътна, изчистена материя, която пада красиво и изглежда скъпо с минимум украса. Идеален е за модерна, елегантна булка, която търси чиста линия без излишен блясък. Разгледайте оригиналните сатенени модели Demetrios в салон Арети, София.",
    intro_en: "Satin is a dense, clean fabric that drapes beautifully and looks expensive with minimal embellishment. It is ideal for a modern, elegant bride who wants a clean line without excess sparkle. Explore the original Demetrios satin gowns at Areti, Sofia.",
    intro_el: "Το σατέν είναι ένα πυκνό, καθαρό ύφασμα που πέφτει όμορφα και δείχνει πολυτελές με ελάχιστη διακόσμηση. Ιδανικό για μια μοντέρνα, κομψή νύφη που θέλει καθαρή γραμμή χωρίς υπερβολική λάμψη. Ανακαλύψτε τα αυθεντικά σατέν νυφικά Demetrios στην Areti, Σόφια.",
    meta_bg: "Булчински рокли от сатен в София — плътна, изчистена материя с красив пад. Оригинални модели Demetrios, цени от 1 000 €. Проба в Арети.",
    meta_en: "Satin wedding dresses in Sofia — a dense, clean fabric with a beautiful drape. Original Demetrios styles from €1,000. Fittings at Areti.",
    meta_el: "Νυφικά από σατέν στη Σόφια — πυκνό, καθαρό ύφασμα με όμορφη πτώση. Αυθεντικά μοντέλα Demetrios, από 1.000 €. Πρόβα στην Areti.",
  },
  mikado: {
    bg: "микадо", en: "mikado", el: "μικάντο",
    h1_bg: "Булчински рокли от микадо", h1_en: "Mikado Wedding Dresses", h1_el: "Νυφικά από μικάντο",
    intro_bg: "Микадото е плътен, структуриран копринен плат, който държи формата и създава архитектурни, скулптурни силуети. За булка, която иска изчистена, но впечатляваща визия, микадото е сред най-луксозните избори. В Арети предлагаме оригинални модели Demetrios от микадо.",
    intro_en: "Mikado is a dense, structured silk-blend fabric that holds its shape and creates architectural, sculptural silhouettes. For a bride who wants a clean yet commanding look, mikado is one of the most luxurious choices. Areti offers original Demetrios mikado gowns.",
    intro_el: "Το μικάντο είναι ένα πυκνό, δομημένο μεταξωτό ύφασμα που κρατά το σχήμα του και δημιουργεί αρχιτεκτονικές, γλυπτές σιλουέτες. Για μια νύφη που θέλει καθαρή αλλά επιβλητική εμφάνιση, το μικάντο είναι από τις πιο πολυτελείς επιλογές. Η Areti προσφέρει αυθεντικά νυφικά Demetrios από μικάντο.",
    meta_bg: "Булчински рокли от микадо в София — плътен, структуриран плат за скулптурен силует. Оригинални модели Demetrios, цени от 1 000 €. Проба в Арети.",
    meta_en: "Mikado wedding dresses in Sofia — a dense, structured fabric for a sculptural silhouette. Original Demetrios styles from €1,000. Fittings at Areti.",
    meta_el: "Νυφικά από μικάντο στη Σόφια — δομημένο ύφασμα για γλυπτή σιλουέτα. Αυθεντικά μοντέλα Demetrios, από 1.000 €. Πρόβα στην Areti.",
  },
};

function MaterialSeo({ lang, setRoute, goMaterial, slug, count }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const data = MATERIAL_PAGES[slug];
  if (!data) return null;
  const others = Object.entries(MATERIAL_PAGES).filter(([s]) => s !== slug);
  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px 0" }}>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {T(`Защо булчинска рокля от ${data.bg}?`, `Why a ${data.en} wedding dress?`, `Γιατί νυφικό με ${data.el};`)}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 16 }}>
        {T(data.intro_bg, data.intro_en, data.intro_el || data.intro_en)}
      </p>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 24, fontSize: 14, color: "var(--ink-mute)" }}>
        <span>{count} {T("модела в салона", "styles in store", "μοντέλα στο κατάστημα")}</span>
        <span>{T("Цени от 1 000 €", "Prices from €1,000", "Τιμές από 1.000 €")}</span>
        <span>{T("Оригинални Demetrios", "Original Demetrios", "Αυθεντικά Demetrios")}</span>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {T("Запази проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
        </button>
        <button className="btn" onClick={() => setRoute("collection")}>
          {T("Всички булчински рокли", "All wedding dresses", "Όλα τα νυφικά")}
        </button>
      </div>
      <div style={{ fontSize: 14, color: "var(--ink-soft)" }}>
        <strong>{T("Други материи:", "Other fabrics:", "Άλλα υφάσματα:")}</strong>{" "}
        {others.map(([s, d], i) => (
          <span key={s}>
            <a href={withLang(`/collection/materii/${s}`, lang)} onClick={(e) => { e.preventDefault(); goMaterial && goMaterial(s); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
              {T(d.h1_bg, d.h1_en, d.h1_el || d.h1_en)}
            </a>{i < others.length - 1 ? " · " : ""}
          </span>
        ))}
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
//  City landing pages — /collection/gradove/<slug>. Target "булчински рокли
//  <град>" queries. GA4 shows Varna (13%) and Plovdiv (10%) are the biggest
//  markets after Sofia; those brides travel to the Sofia salon, so the page's
//  job is to rank for the city query AND answer "is it worth the trip / how
//  does it work from out of town". BG + EN only (Greek brides don't search
//  Bulgarian city names). A city page shows the full collection — the unique
//  value is the travel/logistics copy, not a filtered grid.
//  Slugs kept in sync with CITY_IDS in router.js.
// -----------------------------------------------------------------------------
const CITY_PAGES = {
  varna: {
    bg: "Варна", en: "Varna",
    h1_bg: "Булчински рокли Варна", h1_en: "Wedding Dresses for Varna Brides",
    intro_bg: "Все повече булки от Варна и Черноморието избират да подберат роклята си в София — за да имат достъп до оригиналните колекции Demetrios, Cosmobella и Platinum на едно място. Салон Арети е официалният представител на Demetrios за България и се намира в кв. Лозенец, София. Пътуването си заслужава: избор от над 100 модела, лична консултация със стилист и корекции в собственото ни ателие.",
    intro_en: "More and more brides from Varna and the Black Sea coast choose to select their gown in Sofia — for one-stop access to the original Demetrios, Cosmobella and Platinum collections. Areti is the official Demetrios representative for Bulgaria, in the Lozenets district of Sofia. The trip is worth it: a choice of 100+ styles, a personal stylist consultation and alterations in our own atelier.",
    meta_bg: "Булчински рокли за булки от Варна — оригинални Demetrios в салон Арети, София. Над 100 модела, цени от 1 000 €. Как протича пробата, ако сте от Варна.",
    meta_en: "Wedding dresses for brides from Varna — original Demetrios at Areti, Sofia. 100+ styles from €1,000. How a fitting works when you travel from Varna.",
    distance_bg: "около 450 км (4–5 ч. с кола или влак)",
    distance_en: "about 450 km (4–5 h by car or train)",
    faq_bg: [
      { q: "Струва ли си да пътувам от Варна до София за булчинска рокля?", a: "За повечето наши клиентки от Варна — да. В София имате достъп до пълните оригинални колекции Demetrios, Cosmobella и Platinum на едно място, с лична проба и корекции на място. Препоръчваме да планирате 2–3 посещения общо за целия процес." },
      { q: "Колко посещения са нужни, ако съм от Варна?", a: "Обикновено 2–3: първо за избор и премерване, второ за проба след корекциите и трето за финалното взимане. Много булки от Варна комбинират първите две в един уикенд." },
      { q: "Може ли да поръчам рокля, без да идвам всеки път?", a: "Избор и първо премерване правим на място — за да сме сигурни в размера и силуета. След това координираме корекциите така, че да идвате възможно най-малко пъти. Свържете се с нас, за да уточним график според разстоянието." },
    ],
    faq_en: [
      { q: "Is it worth travelling from Varna to Sofia for a wedding dress?", a: "For most of our Varna clients — yes. In Sofia you get the full original Demetrios, Cosmobella and Platinum collections in one place, with a personal fitting and on-site alterations. We suggest planning 2–3 visits for the whole process." },
      { q: "How many visits do I need if I'm from Varna?", a: "Usually 2–3: first for selection and measurements, second for a fitting after alterations, third to collect. Many Varna brides combine the first two into one weekend." },
      { q: "Can I order a dress without coming every time?", a: "Selection and the first measurement are done in person — so we're sure of the size and silhouette. After that we coordinate the alterations to minimise your trips. Contact us to plan a schedule that fits the distance." },
    ],
  },
  plovdiv: {
    bg: "Пловдив", en: "Plovdiv",
    h1_bg: "Булчински рокли Пловдив", h1_en: "Wedding Dresses for Plovdiv Brides",
    intro_bg: "Пловдив е само на час и половина от София, затова много булки от града избират да подберат роклята си при нас — с достъп до пълните оригинални колекции Demetrios, Cosmobella и Platinum. Салон Арети е официалният представител на Demetrios за България, в кв. Лозенец. Близостта прави всичко лесно: идвате за избор и проба, а корекциите правим на място в собственото ни ателие.",
    intro_en: "Plovdiv is just an hour and a half from Sofia, so many brides from the city choose to select their gown with us — with access to the full original Demetrios, Cosmobella and Platinum collections. Areti is the official Demetrios representative for Bulgaria, in the Lozenets district. The short distance makes it easy: you come for selection and fitting, and we do alterations on site in our own atelier.",
    meta_bg: "Булчински рокли за булки от Пловдив — оригинални Demetrios в салон Арети, София, на 1,5 ч. Над 100 модела, цени от 1 000 €. Запазете час за проба.",
    meta_en: "Wedding dresses for brides from Plovdiv — original Demetrios at Areti, Sofia, 1.5 h away. 100+ styles from €1,000. Book a fitting.",
    distance_bg: "около 150 км (1,5 ч. с кола)",
    distance_en: "about 150 km (1.5 h by car)",
    faq_bg: [
      { q: "Колко път е от Пловдив до салона в София?", a: "Около 150 км, или час и половина с кола по магистрала „Тракия“. Повечето булки от Пловдив идват за деня — избор сутрин, проба и консултация, и обратно." },
      { q: "Колко посещения са нужни, ако съм от Пловдив?", a: "Обикновено 2–3: за избор и премерване, за проба след корекциите и за финалното взимане. Заради близостта повечето булки от Пловдив се справят спокойно с дневни посещения." },
      { q: "Правите ли корекциите на място?", a: "Да — всички корекции (дължина, стесняване, презрамки, деколте) се правят в нашето ателие в София, от същата шивачка, която работи по булчинските рокли. Не е нужно да търсите шивач в Пловдив." },
    ],
    faq_en: [
      { q: "How far is the Sofia salon from Plovdiv?", a: "About 150 km, or an hour and a half by car on the Trakia motorway. Most Plovdiv brides come for the day — selection in the morning, a fitting and consultation, and back." },
      { q: "How many visits do I need if I'm from Plovdiv?", a: "Usually 2–3: selection and measurements, a fitting after alterations, and collection. Thanks to the short distance, most Plovdiv brides manage comfortably with day trips." },
      { q: "Do you do the alterations on site?", a: "Yes — all alterations (length, taking in, straps, neckline) are done in our Sofia atelier, by the same seamstress who works on the bridal gowns. No need to find a tailor in Plovdiv." },
    ],
  },
  burgas: {
    bg: "Бургас", en: "Burgas",
    h1_bg: "Булчински рокли Бургас", h1_en: "Wedding Dresses for Burgas Brides",
    intro_bg: "Булките от Бургас и Южното Черноморие все по-често идват в София за роклята си — заради достъпа до пълните оригинални колекции Demetrios, Cosmobella и Platinum на едно място. Салон Арети е официалният представител на Demetrios за България, в кв. Лозенец. Пътуването си заслужава: избор от над 100 модела, лична консултация със стилист и корекции в собственото ни ателие.",
    intro_en: "Brides from Burgas and the southern Black Sea coast increasingly come to Sofia for their gown — for access to the full original Demetrios, Cosmobella and Platinum collections in one place. Areti is the official Demetrios representative for Bulgaria, in the Lozenets district. The trip is worth it: a choice of 100+ styles, a personal stylist consultation and alterations in our own atelier.",
    meta_bg: "Булчински рокли за булки от Бургас — оригинални Demetrios в салон Арети, София. Над 100 модела, цени от 1 000 €. Как протича пробата, ако сте от Бургас.",
    meta_en: "Wedding dresses for brides from Burgas — original Demetrios at Areti, Sofia. 100+ styles from €1,000. How a fitting works when you travel from Burgas.",
    distance_bg: "около 390 км (4 ч. с кола)",
    distance_en: "about 390 km (4 h by car)",
    faq_bg: [
      { q: "Струва ли си да пътувам от Бургас до София за булчинска рокля?", a: "За повечето наши клиентки от Бургас — да. В София имате пълните оригинални колекции Demetrios, Cosmobella и Platinum на едно място, с лична проба и корекции на място. Препоръчваме да планирате 2–3 посещения за целия процес." },
      { q: "Колко посещения са нужни, ако съм от Бургас?", a: "Обикновено 2–3: първо за избор и премерване, второ за проба след корекциите и трето за финалното взимане. Много булки от Бургас комбинират първите две в един уикенд." },
      { q: "Може ли да поръчам рокля, без да идвам всеки път?", a: "Избор и първо премерване правим на място — за да сме сигурни в размера и силуета. След това координираме корекциите така, че да идвате възможно най-малко пъти. Свържете се с нас, за да уточним график според разстоянието." },
    ],
    faq_en: [
      { q: "Is it worth travelling from Burgas to Sofia for a wedding dress?", a: "For most of our Burgas clients — yes. In Sofia you get the full original Demetrios, Cosmobella and Platinum collections in one place, with a personal fitting and on-site alterations. We suggest planning 2–3 visits for the whole process." },
      { q: "How many visits do I need if I'm from Burgas?", a: "Usually 2–3: first for selection and measurements, second for a fitting after alterations, third to collect. Many Burgas brides combine the first two into one weekend." },
      { q: "Can I order a dress without coming every time?", a: "Selection and the first measurement are done in person — so we're sure of the size and silhouette. After that we coordinate the alterations to minimise your trips. Contact us to plan a schedule that fits the distance." },
    ],
  },
};

function CitySeo({ lang, setRoute, goCity, slug, count }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const data = CITY_PAGES[slug];
  if (!data) return null;
  const others = Object.entries(CITY_PAGES).filter(([s]) => s !== slug);
  const city = isBg ? data.bg : data.en;
  const faq = isBg ? data.faq_bg : data.faq_en;
  return (
    <section style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px 0" }}>
      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(24px, 3vw, 36px)", fontWeight: 400, marginBottom: 12 }}>
        {isBg ? `Как протича пробата, ако сте от ${city}` : `How a fitting works when you're from ${city}`}
      </h2>
      <p style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)", marginBottom: 16 }}>
        {isBg
          ? `Салон Арети е в кв. Лозенец, София — ${data.distance_bg} от ${city}. Първото посещение е за избор и премерване; след това коригираме роклята в нашето ателие и идвате за проба и финално взимане. Планираме графика според разстоянието, за да идвате възможно най-малко пъти.`
          : `Areti is in the Lozenets district of Sofia — ${data.distance_en} from ${city}. The first visit is for selection and measurements; we then alter the gown in our atelier and you return for a fitting and collection. We plan the schedule around the distance to keep your trips to a minimum.`}
      </p>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 24, fontSize: 14, color: "var(--ink-mute)" }}>
        <span>{count} {T("модела в салона", "styles in store", "μοντέλα στο κατάστημα")}</span>
        <span>{T("Цени от 1 000 €", "Prices from €1,000", "Τιμές από 1.000 €")}</span>
        <span>{T("Оригинални Demetrios", "Original Demetrios", "Αυθεντικά Demetrios")}</span>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
        <button className="btn btn-solid" onClick={() => setRoute("booking")}>
          {T("Запази проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
        </button>
        <button className="btn" onClick={() => setRoute("collection")}>
          {T("Всички булчински рокли", "All wedding dresses", "Όλα τα νυφικά")}
        </button>
      </div>

      <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(22px, 2.6vw, 30px)", fontWeight: 400, marginBottom: 16 }}>
        {T("Често задавани въпроси", "Frequently asked questions", "Συχνές ερωτήσεις")}
      </h2>
      <div style={{ marginBottom: 24 }}>
        {faq.map((item, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{item.q}</div>
            <div style={{ fontSize: 15, lineHeight: 1.7, color: "var(--ink-soft)" }}>{item.a}</div>
          </div>
        ))}
      </div>

      {others.length > 0 && (
        <div style={{ fontSize: 14, color: "var(--ink-soft)" }}>
          <strong>{isBg ? "От друг град?" : "From another city?"}</strong>{" "}
          {others.map(([s, d], i) => (
            <span key={s}>
              <a href={withLang(`/collection/gradove/${s}`, lang)} onClick={(e) => { e.preventDefault(); goCity && goCity(s); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
                {isBg ? d.h1_bg : `Wedding dresses ${d.en}`}
              </a>{i < others.length - 1 ? " · " : ""}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function CollectionPage({ lang, setRoute, initCollection = null, initSilhouette = null, initMaterial = null, initCity = null, goSilhouette, goMaterial, goCity, favorites = [], toggleFavorite, goProduct }) {
  const t = i18n[lang];
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  // Locale-aware field picker for the landing-page data objects: prefers a
  // Greek *_el field when present, otherwise bg/en.
  const pk = (o, k) => (lang === "el" && o[k + "_el"]) ? o[k + "_el"] : isBg ? o[k + "_bg"] : o[k + "_en"];
  // "2027" travels through the collectionId slot so App.jsx needs no new state;
  // it is a landing page, not a COLLECTIONS entry, so colData stays null.
  const seasonData = initCollection === SEASON_ID ? SEASON_2027 : null;
  const seasonDresses = seasonData ? DRESSES.filter(isSeasonDress) : [];
  const colData = initCollection && !seasonData ? COLLECTIONS.find(c => c.id === initCollection) : null;
  const silData = initSilhouette ? SILHOUETTE_PAGES[initSilhouette] : null;
  const silName = silData ? (isBg ? silData.bg : silData.en) : null;
  const silCount = silData ? DRESSES.filter(d => isBridalSilhouette(d, silData.bg)).length : 0;
  const matData = initMaterial ? MATERIAL_PAGES[initMaterial] : null;
  const matDresses = matData ? DRESSES.filter(d => dressHasMaterial(d, initMaterial)) : [];
  const matCount = matDresses.length;
  // City landing pages show the full catalogue — the differentiation is the
  // travel/logistics copy in CitySeo, not a filtered grid.
  const cityData = initCity ? CITY_PAGES[initCity] : null;
  const cityCount = DRESSES.length;
  const isEvening = initCollection === "evening";
  // CTR-optimized titles: pages already earn impressions, but generic titles
  // win few clicks (GSC: /collection/demetrios 1% CTR at 506 impressions).
  // Numbers + price anchors + concrete benefit lift SERP click-through.
  const colCount = initCollection ? DRESSES.filter(d => d.collection === initCollection).length : DRESSES.length;
  const CTR_TITLES = {
    bg: {
      demetrios:   `Булчински рокли Demetrios — ${colCount} модела от 1 500 € | Арети София`,
      cosmobella:  `Булчински рокли Cosmobella — цени от 1 000 € | Арети София`,
      platinum:    `Луксозни булчински рокли Platinum от 2 500 € | Арети София`,
      destination: `Сватбени рокли Destination Romance — бохо и плажна сватба | Арети`,
    },
    en: {
      demetrios:   `Demetrios Wedding Dresses — ${colCount} styles from €1,500 | Areti Sofia`,
      cosmobella:  `Cosmobella Wedding Dresses — prices from €1,000 | Areti Sofia`,
      platinum:    `Luxury Platinum Wedding Dresses from €2,500 | Areti Sofia`,
      destination: `Destination Romance Wedding Dresses — boho & beach | Areti`,
    },
    el: {
      demetrios:   `Νυφικά Demetrios — ${colCount} μοντέλα από 1.500 € | Areti Σόφια`,
      cosmobella:  `Νυφικά Cosmobella — τιμές από 1.000 € | Areti Σόφια`,
      platinum:    `Πολυτελή νυφικά Platinum από 2.500 € | Areti Σόφια`,
      destination: `Νυφικά Destination Romance — boho & παραλία | Areti`,
    },
  };
  // 3-way string picker. matData/silData/seasonData landing copy has no Greek
  // source yet, so those branches stay bg/en and fall back to English for el —
  // the collection and default pages below carry real Greek.
  const L3 = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  useSeo({
    title: seasonData
      ? (lang === "el" ? seasonData.title_el(seasonDresses.length) : isBg ? seasonData.title_bg(seasonDresses.length) : seasonData.title_en(seasonDresses.length))
      : cityData
      ? (isBg ? `Булчински рокли ${cityData.bg} — салон Арети, София | Demetrios` : `Wedding Dresses for ${cityData.en} Brides — Areti, Sofia`)
      : matData
      ? L3(`${matData.h1_bg} в София — ${matCount} модела Demetrios | Арети`, `${matData.h1_en} in Sofia — ${matCount} Demetrios styles | Areti`, `${matData.h1_el} στη Σόφια — ${matCount} μοντέλα Demetrios | Areti`)
      : silData
      ? L3(`${silData.h1_bg} в София — ${silCount} модела Demetrios | Арети`, `${silData.h1_en} in Sofia — ${silCount} Demetrios styles | Areti`, `${silData.h1_el} στη Σόφια — ${silCount} μοντέλα Demetrios | Areti`)
      : isEvening
      // Search Console 2026-11: "бални рокли" is the biggest evening query
      // (1,007 impressions, 9 clicks) and the title did not contain the phrase
      // — "Бални и абитуриентски рокли" splits it. The exact phrase now leads;
      // "бални рокли 2027" (611 impr.) and "абитуриентски" stay. The prom blog
      // post was retitled to a how-to so the two stop competing.
      ? L3("Бални рокли София 2027 — абитуриентски и официални | Арети", "Prom & Evening Dresses 2027 in Sofia | Areti", "Βραδινά & φορέματα αποφοίτησης 2027 στη Σόφια | Areti")
      : colData
        ? ((CTR_TITLES[lang] || CTR_TITLES.en)[initCollection] || L3(`Луксозни булчински рокли ${colData.label} в София | Арети`, `Luxury ${colData.label} Wedding Dresses in Sofia | Areti`, `Πολυτελή νυφικά ${colData.label} στη Σόφια | Areti`))
        : L3("Булчински и сватбени рокли София — 100+ модела от 1 000 € | Арети", "Wedding Dresses Sofia — 100+ styles from €1,000 | Areti", "Νυφικά στη Σόφια — 100+ μοντέλα Demetrios από 1.000 € | Areti"),
    description: seasonData
      ? (pk(seasonData, "meta"))
      : cityData
      ? (isBg ? cityData.meta_bg : cityData.meta_en)
      : matData
      ? (pk(matData, "meta"))
      : silData
      ? (pk(silData, "meta"))
      : isEvening
      ? L3(
          `Бални рокли в София — ${colCount} модела абитуриентски, официални и вечерни рокли в салон Арети. Проба по предварителен час, корекции в ателието.`,
          `Prom, ball and formal dresses in Sofia — ${colCount} styles at Areti. Fitting by appointment, in-house alterations.`,
          `Φορέματα αποφοίτησης, μπαλ και επίσημα στη Σόφια — ${colCount} μοντέλα στην Areti. Πρόβα με ραντεβού, προσαρμογές επιτόπου.`)
      : colData
        ? L3(colData.seo_desc_bg || colData.desc_bg, colData.seo_desc_en || colData.desc_en, colData.seo_desc_el || colData.seo_desc_en || colData.desc_en)
        : L3(
            "Над 100 булчински и сватбени рокли в София — цени от 1 000 до 4 000 €. Demetrios, Cosmobella, Platinum, Destination Romance. Проба по час в Арети.",
            "Over 100 wedding dresses in Sofia — from €1,000 to €4,000. Demetrios, Cosmobella, Platinum, Destination Romance. Fittings at Areti.",
            "Πάνω από 100 νυφικά στη Σόφια — τιμές 1.000 έως 4.000 €. Demetrios, Cosmobella, Platinum, Destination Romance. Πρόβα με ραντεβού στην Areti."),
    image: DRESSES[0]?.imgs?.[0] || DRESSES[0]?.img,
    url: cityData ? `/collection/gradove/${initCity}` : matData ? `/collection/materii/${initMaterial}` : silData ? `/collection/silueti/${initSilhouette}` : initCollection ? `/collection/${initCollection}` : "/collection",
    // City pages are BG + EN only; pass explicit alternates (no el) so the
    // hreflang set does not advertise a Greek twin that is not prerendered.
    ...(cityData ? { alternates: { bg: `/collection/gradove/${initCity}`, en: `/en/collection/gradove/${initCity}` } } : {}),
    lang,
    keywords: seasonData
      ? (isBg ? "булчински рокли 2027, сватбени рокли 2027, нова колекция Demetrios, булчински рокли София" : "wedding dresses 2027, new Demetrios collection, bridal Sofia")
      : cityData
      ? (isBg ? `булчински рокли ${cityData.bg}, сватбени рокли ${cityData.bg}, булчинска рокля ${cityData.bg}, Арети София` : `wedding dresses ${cityData.en}, bridal ${cityData.en} Bulgaria, Areti Sofia`)
      : matData
      ? (isBg ? `булчинска рокля ${matData.bg}, булчински рокли от ${matData.bg} София, Demetrios` : `${matData.en} wedding dress, ${matData.en} bridal Sofia`)
      : silData
      ? (isBg ? `булчинска рокля ${silData.bg.toLowerCase()}, ${silData.bg.toLowerCase()} булчински рокли София, Demetrios` : `${silData.en.toLowerCase()} wedding dress, ${silData.en.toLowerCase()} bridal Sofia`)
      : "колекции булчински рокли, Demetrios, Cosmobella, Platinum, Destination Romance, сватбени рокли София",
    jsonLd: { "@graph": [
      breadcrumbSchema([
        { name: T("Начало", "Home", "Αρχική"), url: "/" },
        { name: T("Колекция", "Collection", "Συλλογή"), url: "/collection" },
        ...(colData ? [{ name: colData.label, url: `/collection/${colData.id}` }] : []),
        ...(silData ? [{ name: pk(silData, "h1"), url: `/collection/silueti/${initSilhouette}` }] : []),
        ...(matData ? [{ name: pk(matData, "h1"), url: `/collection/materii/${initMaterial}` }] : []),
        ...(cityData ? [{ name: isBg ? cityData.h1_bg : cityData.h1_en, url: `/collection/gradove/${initCity}` }] : []),
        ...(seasonData ? [{ name: isBg ? "Колекция 2027" : "2027 Collection", url: `/collection/${SEASON_ID}` }] : []),
      ]),
      ...(seasonData ? [faqSchema(SEASON_FAQ[isBg ? "bg" : "en"])] : []),
      collectionItemListSchema(
        (seasonData ? seasonDresses
          : cityData ? DRESSES
          : matData ? matDresses
          : silData ? DRESSES.filter(d => isBridalSilhouette(d, silData.bg))
          : initCollection ? DRESSES.filter(d => d.collection === initCollection)
          : DRESSES),
        lang,
      ),
      ...(!initCollection && !silData && !matData && !cityData ? [faqSchema(COLLECTION_FAQ[lang] || COLLECTION_FAQ.bg)] : []),
      ...(cityData ? [faqSchema(isBg ? cityData.faq_bg : cityData.faq_en)] : []),
      // Evening collection has its own FAQ block on the page — declare it too.
      ...(initCollection === "evening" ? [faqSchema(EVENING_FAQ[lang] || EVENING_FAQ.bg)] : []),
    ]},
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [filters, setFilters] = useState({});
  const [sortBy, setSortBy] = useState("new");
  const [activeCol, setActiveCol] = useState(initCollection);
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  const [gridCols, setGridCols] = useState(isMobile ? 2 : 2);
  const [visibleCount, setVisibleCount] = useState(INITIAL_PAGE_SIZE);

  useEffect(() => { setActiveCol(initCollection); }, [initCollection]);

  // Reset pagination whenever the tab / filters / sort change
  useEffect(() => { setVisibleCount(INITIAL_PAGE_SIZE); }, [activeCol, filters, sortBy]);

  // Build cross-collection ordered list:
  // When a specific collection is selected, continue into subsequent collections
  // so the "Виж още" button flows naturally across all collections.
  const displayList = useMemo(() => {
    // Silhouette landing page: show every dress with this silhouette, in
    // collection order, then apply any extra user filters/sort on top.
    if (silData) {
      const ordered = COLLECTIONS.flatMap(c => DRESSES.filter(d => d.collection === c.id && isBridalSilhouette(d, silData.bg)));
      return applyFiltersAndSort(ordered, filters, sortBy);
    }
    if (matData) {
      const ordered = COLLECTIONS.flatMap(c => DRESSES.filter(d => d.collection === c.id && dressHasMaterial(d, initMaterial)));
      return applyFiltersAndSort(ordered, filters, sortBy);
    }
    if (cityData) {
      const ordered = COLLECTIONS.flatMap(c => DRESSES.filter(d => d.collection === c.id));
      return applyFiltersAndSort(ordered, filters, sortBy);
    }
    if (seasonData) {
      // Before the first 2027 delivery: the twelve highest style numbers of the
      // main line stand in, so the page is never an empty grid.
      const list = seasonDresses.length
        ? seasonDresses
        : DRESSES.filter(d => d.collection === "demetrios").slice(-12).reverse();
      return applyFiltersAndSort(list, filters, sortBy);
    }
    if (!activeCol) {
      // All: respect collection order (cosmobella → demetrios → … → evening)
      const ordered = COLLECTIONS.flatMap(c => DRESSES.filter(d => d.collection === c.id));
      return applyFiltersAndSort(ordered, filters, sortBy);
    }
    // Start from the selected collection, then append subsequent ones
    const startIdx = COLLECTIONS.findIndex(c => c.id === activeCol);
    const ordered = [];
    for (let i = startIdx; i < COLLECTIONS.length; i++) {
      DRESSES.filter(d => d.collection === COLLECTIONS[i].id).forEach(d => ordered.push(d));
    }
    return applyFiltersAndSort(ordered, filters, sortBy);
  }, [activeCol, filters, sortBy, initSilhouette, initMaterial, initCity]);

  // How many dresses the heading is actually talking about. NOT displayList —
  // that intentionally continues into the following collections so "Виж още"
  // flows on, which would have the Demetrios page claim 99 styles instead of 53.
  const headingCount = seasonData
    ? seasonDresses.length
    : cityData
    ? cityCount
    : matData
    ? matCount
    : silData
    ? DRESSES.filter(d => isBridalSilhouette(d, silData.bg)).length
    : activeCol
      ? DRESSES.filter(d => d.collection === activeCol).length
      : DRESSES.length;

  // What's currently visible in the grid
  const visibleItems = displayList.slice(0, visibleCount);
  const remaining = displayList.length - visibleCount;
  const hasMore = remaining > 0;
  const allShown = displayList.length > 0 && !hasMore;
  // Is the active collection itself exhausted (but more from next ones)?
  const activeColCount = activeCol ? DRESSES.filter(d => d.collection === activeCol).length : 0;

  const activeCount = Object.values(filters).filter(v => Array.isArray(v) ? v.length > 0 : v != null).length;
  const activeColData = COLLECTIONS.find(c => c.id === activeCol);

  // Which collection is currently at the "edge" of what's visible
  const nextColLabel = useMemo(() => {
    if (!activeCol || !hasMore) return null;
    const lastVisible = visibleItems[visibleItems.length - 1];
    if (!lastVisible) return null;
    const lastColIdx = COLLECTIONS.findIndex(c => c.id === lastVisible.collection);
    const nextCol = COLLECTIONS[lastColIdx + 1];
    if (nextCol && lastVisible.collection !== activeCol) return null; // already into next
    return nextCol ? nextCol.label : null;
  }, [visibleItems, activeCol, hasMore]);

  const handleLoadMore = () => {
    setVisibleCount(v => Math.min(v + PAGE_SIZE, displayList.length + 1));
  };

  const handleRestart = () => {
    setVisibleCount(PAGE_SIZE);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="page-enter">
      <div className="collection-head">
        <div>
          <div className="t-eyebrow" style={{ marginBottom: 24 }}>{t.collection.crumb}</div>
          {/* The H1 used to be the bare collection name — "Demetrios",
              "Cosmobella", "Вечерни рокли" — on all five collection pages. The
              title carried the keywords and the strongest heading on the page
              carried none of them. */}
          <h1>
            {seasonData ? (pk(seasonData, "h1"))
              : cityData ? (isBg ? cityData.h1_bg : cityData.h1_en)
              : matData ? (pk(matData, "h1"))
              : silData ? (pk(silData, "h1"))
              : activeCol === "evening"
                ? (lang === "el" ? <>Βραδινά, μπαλ και <em>φορέματα αποφοίτησης</em></> : isBg ? <>Бални и <em>абитуриентски</em> рокли в София</> : <>Evening, prom and <em>formal</em> dresses</>)
              : activeColData
                ? (lang === "el" ? <>Νυφικά <em>{collectionLabel(activeColData, lang)}</em></>
                   : isBg ? <>Булчински рокли <em>{collectionLabel(activeColData, lang)}</em></>
                          : <><em>{collectionLabel(activeColData, lang)}</em> wedding dresses</>)
              : (lang === "el" ? <>Νυφικά στη <em>Σόφια</em></> : isBg ? <>Булчински и сватбени рокли <em>София</em></> : <>Wedding Dresses in <em>Sofia</em></>)}
          </h1>
          {seasonData ? (
            <>
              <p className="collection-intro">{pk(seasonData, "intro")}</p>
              {seasonDresses.length === 0 && (
                <p className="collection-intro" style={{ borderLeft: "2px solid var(--champagne-deep)", paddingLeft: 16 }}>
                  {pk(seasonData, "notice")}{' '}
                  <a href={withLang("/booking", lang)} onClick={(e) => { e.preventDefault(); setRoute("booking"); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
                    {T("Запази час →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
                  </a>
                </p>
              )}
            </>
          ) : cityData ? (
            <p className="collection-intro">
              {isBg ? cityData.intro_bg : cityData.intro_en}{' '}
              <a href={withLang("/booking", lang)} onClick={(e) => { e.preventDefault(); setRoute("booking"); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
                {T("Запазете час за проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
              </a>
            </p>
          ) : matData ? (
            <p className="collection-intro">
              {pk(matData, "intro")}{' '}
              <a href={withLang("/collection", lang)} onClick={(e) => { e.preventDefault(); setRoute("collection"); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
                {T("Вижте всички булчински рокли →", "See all wedding dresses →", "Δείτε όλα τα νυφικά →")}
              </a>
            </p>
          ) : silData ? (
            <p className="collection-intro">
              {pk(silData, "intro")}{' '}
              <a href={withLang("/collection", lang)} onClick={(e) => { e.preventDefault(); setRoute("collection"); }} style={{ color: "var(--ink-soft)", textDecoration: "underline" }}>
                {T("Вижте всички булчински рокли →", "See all wedding dresses →", "Δείτε όλα τα νυφικά →")}
              </a>
            </p>
          ) : activeColData ? (
            <>
              <p style={{ fontFamily: 'var(--f-serif)', fontSize: 16, fontStyle: 'italic', opacity: 0.7, marginTop: 12, maxWidth: 480 }}>
                {T(activeColData.desc_bg, activeColData.desc_en, activeColData.desc_el || activeColData.desc_en)}
              </p>
              <p className="collection-intro">
                {activeCol === "evening"
                  ? (T(
                      `Бални рокли в София — абитуриентски, официални и вечерни рокли за бал, сватба като гостенка, кръщене или коктейл. Подбрани от салон Арети в Лозенец. Проба по предварителен час, корекции в собственото ни ателие.`, `Evening, prom and formal dresses in Sofia — elegant gowns for proms, weddings, christenings and cocktail events. Curated by Areti bridal salon in Lozenets. Fittings by appointment.`, `Βραδινά και επίσημα φορέματα στη Σόφια — κομψά φορέματα για χορό αποφοίτησης, γάμο, βάφτιση και κοκτέιλ. Επιλεγμένα από το νυφικό κατάστημα Areti στο Lozenets. Δοκιμές με ραντεβού.`))
                  : T(`Луксозни булчински и сватбени рокли от колекция ${activeColData.label} — част от каталога на Demetrios в булчински салон Арети, София. Всяка рокля пристига директно от Demetrios, с безплатни корекции до деня на сватбата. Записване за проба по предварителен час.`, `Luxury ${activeColData.label} wedding dresses — part of the Demetrios catalogue at Areti bridal salon, Sofia. Every gown arrives directly from Demetrios, with free alterations until your wedding day. Fittings by appointment.`, `Πολυτελή νυφικά ${activeColData.label} — μέρος του καταλόγου Demetrios στο νυφικό κατάστημα Areti, Σόφια. Κάθε νυφικό έρχεται απευθείας από τη Demetrios, με δωρεάν μεταποιήσεις μέχρι τη μέρα του γάμου. Δοκιμές με ραντεβού.`)}
              </p>
            </>
          ) : (
            <p className="collection-intro">
              {T("Над 100 луксозни булчински и сватбени рокли в София от четирите колекции на Demetrios — Cosmobella, Demetrios, Platinum и Destination Romance. Пет силуета: А-силует, русалка, принцеса, права линия и бохо. Арети е булчински салон и официален представител на Demetrios в България от 1992 г. Цените са от 1 000 до 4 000 €, с безплатни корекции и записване за проба по предварителен час.", "Over 100 luxury wedding dresses in Sofia from the four Demetrios collections — Cosmobella, Demetrios, Platinum and Destination Romance. Five silhouettes: A-line, mermaid, ball gown, column and boho. Areti is a bridal salon and the official Demetrios representative in Bulgaria since 1992. Prices from €1,000 to €4,000, with free alterations and fittings by appointment.", "Πάνω από 100 πολυτελή νυφικά στη Σόφια από τις τέσσερις συλλογές Demetrios — Cosmobella, Demetrios, Platinum και Destination Romance. Πέντε σιλουέτες: γραμμή Α, γοργόνα, πριγκίπισσα, ίσια γραμμή και boho. Η Areti είναι νυφικό κατάστημα και επίσημος αντιπρόσωπος της Demetrios στη Βουλγαρία από το 1992. Τιμές από 1.000 €.")}
            </p>
          )}
        </div>
        <div className="meta-stack">
          <div className="count">{visibleItems.length} / {displayList.length} {T('модела', 'styles', 'μοντέλα')}</div>
        </div>
      </div>

      {!silData && !seasonData && !matData && !cityData && (
        <div className="collection-tabs">
          <button className={`col-tab ${!activeCol ? 'active' : ''}`} onClick={() => setActiveCol(null)}>
            {isBg ? 'Всички' : 'All'}
          </button>
          {COLLECTIONS.map(c => (
            <button key={c.id} className={`col-tab ${activeCol === c.id ? 'active' : ''}`} onClick={() => setActiveCol(c.id)}>
              {collectionLabel(c, lang)}
            </button>
          ))}
        </div>
      )}

      <div className="filter-bar">
        <div className="inner">
          <button className={`filter-chip ${filtersOpen ? "active" : ""}`} onClick={() => setFiltersOpen(!filtersOpen)}>
            {t.collection.filter} {activeCount > 0 && `(${activeCount})`} <span className="chev"></span>
          </button>
          {activeCount > 0 && (
            <button className="filter-chip" onClick={() => setFilters({})}>
              {t.collection.reset} ×
            </button>
          )}
          <span className="results">{t.collection.results(displayList.length)}</span>
          <span className="sort">
            {t.collection.sort}: {t.collection.sort_new}
          </span>
        </div>
      </div>
      {filtersOpen && <FilterPanel t={t} lang={lang} filters={filters} setFilters={setFilters} onClose={() => setFiltersOpen(false)} />}

      <div className="mobile-grid-bar">
        <span className="mobile-grid-count">{visibleItems.length} {T("модела", "styles", "μοντέλα")}</span>
        <div className="grid-toggle">
          <button className={gridCols === 1 ? "active" : ""} onClick={() => setGridCols(1)} aria-label="1 column">
            <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
              <rect x="2" y="2" width="16" height="7" rx="1"/><rect x="2" y="11" width="16" height="7" rx="1"/>
            </svg>
          </button>
          <button className={gridCols === 2 ? "active" : ""} onClick={() => setGridCols(2)} aria-label="2 columns">
            <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16">
              <rect x="2" y="2" width="7" height="7" rx="1"/><rect x="11" y="2" width="7" height="7" rx="1"/>
              <rect x="2" y="11" width="7" height="7" rx="1"/><rect x="11" y="11" width="7" height="7" rx="1"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Section heading for the grid.
          The page went <h1> straight to the <h3> of each dress card, skipping a
          level — an outline that assistive tech reads as broken, and a page
          with no <h2> at all on the site's most important commercial URL. This
          is also the natural place for the "N модела" count and the collection
          or silhouette name. */}
      {/* The H1 above now names the collection, so this says something the H1
          does not: how many, and where. */}
      <h2 className="grid-heading">
        {seasonData && seasonDresses.length === 0
          ? (pk(seasonData, "waiting"))
          : <>
              {T(`${headingCount} модела`, `${headingCount} styles`, `${headingCount} μοντέλα`)}
              <span className="grid-heading-count">
                {T(" в салона в София", " at the Sofia showroom", " στο κατάστημα της Σόφιας")}
              </span>
            </>}
      </h2>

      {/* Grid — render visible items with collection dividers */}
      <CollectionGrid
        items={visibleItems}
        lang={lang}
        gridCols={gridCols}
        goProduct={goProduct}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        activeCol={activeCol}
      />

      {/* Load more / End state */}
      <div style={{ padding: "48px var(--gutter) 80px", textAlign: "center" }}>
        {hasMore && (
          <div>
            {/* Progress indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: "center", marginBottom: 28 }}>
              <div style={{ flex: 1, maxWidth: 200, height: 1, background: "var(--rule)" }} />
              <span style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 14, color: "var(--ink-mute)" }}>
                {visibleItems.length} {T("от", "of", "από")} {displayList.length}
              </span>
              <div style={{ flex: 1, maxWidth: 200, height: 1, background: "var(--rule)" }} />
            </div>
            {/* Progress bar */}
            <div style={{ maxWidth: 320, margin: "0 auto 32px", height: 2, background: "var(--champagne)", borderRadius: 1 }}>
              <div style={{ height: "100%", background: "var(--champagne-deep)", borderRadius: 1, width: `${(visibleItems.length / displayList.length) * 100}%`, transition: "width .4s ease" }} />
            </div>
            <button className="btn btn-solid" onClick={handleLoadMore} style={{ minWidth: 220 }}>
              {T(`Виж още ${Math.min(PAGE_SIZE, remaining)} ${remaining === 1 ? "рокля" : "рокли"}`, `Load ${Math.min(PAGE_SIZE, remaining)} more`, `Φόρτωση ${Math.min(PAGE_SIZE, remaining)} ακόμη`)}
            </button>
            {nextColLabel && (
              <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 13, color: "var(--ink-mute)", marginTop: 12 }}>
                {T(`Следва: ${nextColLabel}`, `Next up: ${nextColLabel}`, `Επόμενη: ${nextColLabel}`)}
              </p>
            )}
          </div>
        )}

        {allShown && displayList.length > 0 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: "center", marginBottom: 28 }}>
              <div style={{ flex: 1, maxWidth: 200, height: 1, background: "var(--rule)" }} />
              <span style={{ fontFamily: "var(--f-display)", fontStyle: "italic", fontSize: 18, color: "var(--ink-soft)" }}>
                {T("Разгледахте всичко", "You've seen it all", "Τα είδατε όλα")}
              </span>
              <div style={{ flex: 1, maxWidth: 200, height: 1, background: "var(--rule)" }} />
            </div>
            <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 15, color: "var(--ink-mute)", marginBottom: 28 }}>
              {T("Искате ли да започнете от начало?", "Would you like to start over?", "Θέλετε να ξεκινήσετε από την αρχή;")}
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <button className="btn btn-solid" onClick={handleRestart}>
                {T("Към началото ↑", "Back to top ↑", "Επιστροφή στην κορυφή ↑")}
              </button>
              <button className="btn" onClick={() => { setActiveCol(null); handleRestart(); }}>
                {T("Всички колекции", "All collections", "Όλες οι συλλογές")}
              </button>
              <button className="btn" onClick={() => setRoute("booking")}>
                {T("Запази проба →", "Book a fitting →", "Κλείστε ραντεβού για δοκιμή →")}
              </button>
            </div>
          </div>
        )}
      </div>

      {!initCollection && !silData && !matData && !cityData && !seasonData && <CollectionSeoContent lang={lang} setRoute={setRoute} goSilhouette={goSilhouette} goMaterial={goMaterial} goCity={goCity} />}
      {initCollection === "evening" && <EveningSeoContent lang={lang} setRoute={setRoute} />}
      {initCollection && <SubCollectionSeo lang={lang} setRoute={setRoute} colId={initCollection} />}
      {silData && <SilhouetteSeo lang={lang} setRoute={setRoute} goSilhouette={goSilhouette} slug={initSilhouette} count={silCount} />}
      {matData && <MaterialSeo lang={lang} setRoute={setRoute} goMaterial={goMaterial} slug={initMaterial} count={matCount} />}
      {cityData && <CitySeo lang={lang} setRoute={setRoute} goCity={goCity} slug={initCity} count={cityCount} />}
      {seasonData && <SeasonSeo lang={lang} setRoute={setRoute} count={seasonDresses.length} />}

      {/* Mobile filter FAB + bottom sheet via portal (avoids page-enter transform) */}
      {createPortal(
        <>
        <button className="mobile-filter-fab" onClick={() => setMobileSheetOpen(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
            <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
          </svg>
          <span>{T("Филтри", "Filters", "Φίλτρα")}</span>
          {activeCount > 0 && <span className="mfab-badge">{activeCount}</span>}
        </button>
        {mobileSheetOpen && (
        <div className="msheet-overlay" onClick={() => setMobileSheetOpen(false)}>
          <div className="msheet" onClick={e => e.stopPropagation()}>
            <div className="msheet-handle" />
            <div className="msheet-head">
              <span>{T("Филтри и сортиране", "Filter & Sort", "Φίλτρα & ταξινόμηση")}</span>
              <button className="msheet-close" onClick={() => setMobileSheetOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" width="18" height="18">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <div className="msheet-body">
              <div className="msheet-section">
                <div className="msheet-label">{T("Колекция", "Collection", "Συλλογή")}</div>
                <div className="msheet-pills">
                  <span className={`filter-pill ${!activeCol ? "on" : ""}`} onClick={() => setActiveCol(null)}>
                    {T("Всички", "All", "Όλα")}
                  </span>
                  {COLLECTIONS.map(c => (
                    <span key={c.id} className={`filter-pill ${activeCol === c.id ? "on" : ""}`} onClick={() => setActiveCol(c.id)}>
                      {collectionLabel(c, lang)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="msheet-section">
                <div className="msheet-label">{T("Силует", "Silhouette", "Σιλουέτα")}</div>
                <div className="msheet-pills">
                  {t.collection.silhouettes.map(s => (
                    <span key={s} className={`filter-pill ${(filters.silhouette || []).includes(s) ? "on" : ""}`}
                      onClick={() => { const cur = filters.silhouette || []; setFilters({ ...filters, silhouette: cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s] }); }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="msheet-section">
                <div className="msheet-label">{T("Подреди", "Sort by", "Ταξινόμηση")}</div>
                <div className="msheet-pills">
                  {[["new", T("Най-нови", "Newest", "Νεότερα")]].map(([val, label]) => (
                    <span key={val} className={`filter-pill ${sortBy === val ? "on" : ""}`} onClick={() => setSortBy(val)}>{label}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="msheet-foot">
              {activeCount > 0 && (
                <button className="msheet-reset" onClick={() => { setFilters({}); setActiveCol(null); }}>
                  {T("Изчисти всички", "Clear all", "Καθαρισμός")}
                </button>
              )}
              <button className="btn btn-solid msheet-apply" onClick={() => setMobileSheetOpen(false)}>
                {T(`Виж ${displayList.length} модела`, `Show ${displayList.length} styles`, `Εμφάνιση ${displayList.length} μοντέλων`)}
              </button>
            </div>
          </div>
        </div>
        )}
        </>,
        document.body
      )}
    </div>
  );
}

// Renders grid with collection-change dividers
function CollectionGrid({ items, lang, gridCols, goProduct, favorites, toggleFavorite, activeCol }) {
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const rows = [];
  let lastCol = null;

  items.forEach((d, i) => {
    // Insert a divider when the collection changes (only when browsing cross-collection)
    if (d.collection !== lastCol && lastCol !== null) {
      const colData = COLLECTIONS.find(c => c.id === d.collection);
      rows.push(
        <div key={`divider-${d.collection}`} className="col-divider">
          <div className="col-divider-inner">
            <div style={{ height: 1, background: "var(--rule)", flex: 1 }} aria-hidden="true" />
            {/* Was a <span>: it looked like a heading and read like one, but
                gave the outline nothing between the page h1 and the card h3s. */}
            <h2 style={{ fontFamily: "var(--f-display)", fontStyle: "italic", fontSize: "clamp(14px, 1.5vw, 18px)", fontWeight: 400, color: "var(--ink-soft)", whiteSpace: "nowrap", padding: "0 20px", margin: 0 }}>
              {colData ? collectionLabel(colData, lang) : d.collection}
            </h2>
            <div style={{ height: 1, background: "var(--rule)", flex: 1 }} aria-hidden="true" />
          </div>
        </div>
      );
    }
    lastCol = d.collection;
    rows.push(
      <DressCard key={d.ref} d={d} lang={lang} onClick={() => goProduct(d.ref)} isFav={favorites.includes(d.ref)} toggleFavorite={toggleFavorite} />
    );
  });

  // We need to wrap non-divider items into the grid. Use a fragment approach:
  // Group consecutive same-collection items and render them in a grid div.
  const segments = [];
  let currentSegment = [];
  let currentIsDivider = false;

  rows.forEach((row, i) => {
    const isDivider = row.key && row.key.startsWith("divider-");
    if (isDivider) {
      if (currentSegment.length) segments.push({ isDivider: false, items: currentSegment });
      segments.push({ isDivider: true, el: row });
      currentSegment = [];
    } else {
      currentSegment.push(row);
    }
  });
  if (currentSegment.length) segments.push({ isDivider: false, items: currentSegment });

  return (
    <>
      {segments.map((seg, i) =>
        seg.isDivider ? (
          <div key={i}>{seg.el}</div>
        ) : (
          <div key={i} className={`collection-grid cols-${gridCols}`}>
            {seg.items}
          </div>
        )
      )}
    </>
  );
}

// Related products for the "you may also like" block. Prefers the same
// collection + silhouette, then same collection, then the rest — and rotates
// the tie-break by the current ref so different products surface different
// neighbours. This spreads internal-link equity across the whole catalogue
// (helping thin product pages get crawled & indexed) instead of always linking
// the same first four dresses on every single product page.
function refSeed(ref) {
  return String(ref).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
}
function getRelatedDresses(current, count = 4) {
  const seed = refSeed(current.ref);
  return DRESSES
    .filter(d => d.ref !== current.ref)
    .map(d => ({
      d,
      rel: (d.collection === current.collection ? 2 : 0) + (d.silhouette === current.silhouette ? 1 : 0),
      spread: (refSeed(d.ref) ^ seed) >>> 0,
    }))
    .sort((a, b) => b.rel - a.rel || a.spread - b.spread)
    .slice(0, count)
    .map(x => x.d);
}

// Silhouette value on the spec sheet → landing page slug. Every product page
// links its silhouette hub this way, so the three hubs collect internal links
// from all 111 dresses instead of only from the guide and the quiz.
const SILHOUETTE_SLUG_BY_VALUE = { "Русалка": "rusalka", "Принцеса": "printsesa", "А-силует": "a-siluet" };

function ProductPage({ lang, setRoute, productRef, favorites = [], toggleFavorite, goBooking, goProduct, goSilhouette, goMaterial }) {
  const t = i18n[lang];
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const dress = DRESSES.find(d => d.ref === productRef) || DRESSES[0];
  const isFav = favorites.includes(dress.ref);
  const isBg = lang === "bg";
  const T = (bg, en, el) => (lang === "el" ? el : isBg ? bg : en);
  const heading = getProductHeading(dress, lang);
  const cardName = `Style ${dress.ref}`;
  // 2027 models carry the salon's own Bulgarian copy (story_bg); everything
  // else uses the deterministic generated description.
  const productDescription = (lang === "bg" && dress.story_bg) ? dress.story_bg : (buildProductDescription(dress, lang) || t.product.desc);
  const productSpecs = buildProductSpecs(dress, lang);
  const colData = COLLECTIONS.find(c => c.id === dress.collection);

  // Unique, trimmed meta description derived from the generated copy
  // (the stored seo_description_* fields are near-duplicate across products).
  const metaDesc = (() => {
    const full = productDescription || "";
    if (full.length <= 160) return full;
    const cut = full.slice(0, 160);
    return cut.slice(0, cut.lastIndexOf(" ")) + "…";
  })();

  useSeo({
    // Attribute-based title (silhouette + fabric), not the stored seo_title_*
    // templates — see buildProductTitle for why.
    title: buildProductTitle(dress, lang),
    description: metaDesc || (T(dress.seo_description_bg, dress.seo_description_en, dress.seo_description_el || dress.seo_description_en)),
    image: dress.imgs?.[0] || dress.img,
    url: `/product/${dress.ref}`,
    type: "product",
    lang,
    keywords: dress.collection === "evening"
      ? `вечерна рокля ${dress.ref}, бална рокля, абитуриентска рокля, ${dress.silhouette}, ${dress.brand || ''}, Арети София`
      : `булчинска рокля ${dress.ref}, ${dress.silhouette}, ${colData?.label || ''}, Demetrios, Арети София`,
    jsonLd: {
      "@graph": [
        // Product markup only where it can be VALID. Evening dresses have no
        // published price, so their Offer carried availability but no price —
        // and Search Console reported exactly those pages as the "14 invalid"
        // rows under Merchant listings AND Product snippets (price is required
        // in both). Markup that can never validate only accumulates errors, so
        // evening pages ship breadcrumbs only; bridal keeps the priced schema.
        ...(dress.collection === "evening" ? [] : [enhancedProductSchema(dress, lang)]),
        breadcrumbSchema([
          { name: "Арети",                         url: "/" },
          { name: T("Колекция", "Collection", "Συλλογή"), url: "/collection" },
          ...(colData ? [{ name: colData.label, url: `/collection/${colData.id}` }] : []),
          { name: heading,                         url: `/product/${dress.ref}` },
        ]),
      ],
    },
    jsonLdId: `product-${dress.ref}`,
  });

  const galleryImgs = dress.imgs && dress.imgs.length > 0 ? dress.imgs : [dress.img, IMG.detail1, IMG.detail2, IMG.detail2];

  return (
    <div className="page-enter">
      <div className="product">
        <div className="product-crumb">
          <a href={withLang("/", lang)} onClick={(e) => { e.preventDefault(); setRoute("home"); }} style={{ cursor: "pointer" }}>Areti</a>
          <a href={withLang("/collection", lang)} onClick={(e) => { e.preventDefault(); setRoute("collection"); }} style={{ cursor: "pointer" }}>{t.product.crumb_back}</a>
          <span style={{ color: "var(--ink)" }}>{cardName}</span>
        </div>
        <div className="product-main">
          <div className="product-gallery">
            <Img src={galleryImgs[0]} alt={getProductAlt(dress, lang, 0)} className="main-img" style={{ cursor: "zoom-in" }} priority width={1200} height={1600} sizes="(max-width: 768px) 100vw, 55vw" />
            {galleryImgs.slice(1, 4).map((imgSrc, i) => (
              <Img key={i} src={imgSrc} alt={getProductAlt(dress, lang, i + 1)} className="thumb" style={{ cursor: "zoom-in" }} width={600} height={800} />
            ))}
            {galleryImgs.length > 4 && (
              <div className="thumb" style={{ background: "var(--bg-deep)", display: "grid", placeItems: "center", cursor: "pointer" }} onClick={() => setLightboxIdx(0)}>
                <span style={{ fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--ink-soft)" }}>+ {galleryImgs.length - 4} {T("снимки", "photos", "φωτογραφίες")}</span>
              </div>
            )}
          </div>
          <aside className="product-info">
            <div className="designer">{t.product.designer}</div>
            <h1>{heading}</h1>
            <div className="ref">{t.product.ref}: {dress.ref}</div>
            <p className="desc">{productDescription}</p>
            <dl>
              {productSpecs.map((s) => {
                const silSlug = s.label === (T("Силует", "Silhouette", "Σιλουέτα")) ? SILHOUETTE_SLUG_BY_VALUE[dress.silhouette] : null;
                // The fabric row links its material hub the same way the
                // silhouette row links its silhouette hub. The material pages
                // sit in Search Console as "discovered — currently not
                // indexed": their only inbound links were each other. Every
                // product page linking its hub gives Google ~100 real paths in.
                const matSlug = s.label === (T("Тъкан", "Fabric", "Ύφασμα"))
                  ? Object.keys(MATERIAL_MATCH).find(m => dressHasMaterial(dress, m))
                  : null;
                const hubHref = silSlug ? `/collection/silueti/${silSlug}` : matSlug ? `/collection/materii/${matSlug}` : null;
                return (
                  <div className="spec-row" key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>
                      {hubHref
                        ? <a href={withLang(hubHref, lang)} onClick={(e) => { e.preventDefault(); if (silSlug && goSilhouette) goSilhouette(silSlug); else if (matSlug && goMaterial) goMaterial(matSlug); else setRoute("collection"); }} style={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 }}>{s.value}</a>
                        : s.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
            <div className="cta-stack" style={{ marginTop: 32 }}>
              <button className="btn btn-solid" onClick={() => (goBooking ? goBooking(dress) : setRoute("booking"))}>{t.product.cta_book}</button>
              <a className="btn" href="tel:+359878521660" onClick={() => trackPhoneCall('product')}>{t.product.cta_inquire}</a>
              <button
                className={`fav-btn-product ${isFav ? "on" : ""}`}
                onClick={() => toggleFavorite && toggleFavorite(dress.ref)}
              >
                <svg viewBox="0 0 24 24" fill={isFav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" width="16" height="16">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                {isFav ? (lang === "bg" ? "В любими ✓" : "Saved ✓") : (lang === "bg" ? "Добави в любими" : "Add to wishlist")}
              </button>
            </div>
          </aside>
        </div>
        <section style={{ padding: "var(--s-9) var(--gutter)", borderTop: "1px solid var(--rule)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", marginBottom: 48 }}>
            <h2 style={{ fontFamily: "var(--f-display)", fontSize: "clamp(40px, 5vw, 72px)", lineHeight: 1 }}>{t.product.similar}</h2>
            <span className="t-meta">— Demetrios 2026</span>
          </div>
          <div className="dress-grid dress-grid--4">
            {getRelatedDresses(dress, 4).map((d) => (
              <DressCard key={d.ref} d={d} lang={lang} onClick={() => { goProduct && goProduct(d.ref); window.scrollTo(0, 0); }} isFav={favorites.includes(d.ref)} toggleFavorite={toggleFavorite} />
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 48 }}>
            <button className="btn" onClick={() => setRoute("collection")}>
              {lang === "bg" ? "Виж цялата колекция" : "View full collection"} <span style={{ fontFamily: "var(--f-serif)", fontSize: 16 }}>→</span>
            </button>
          </div>
        </section>

        {(() => {
          // The blog is Bulgarian-only, so this block is hidden on /en pages —
          // surfacing untranslated articles there would send English visitors
          // to Bulgarian content and dilute the English locale.
          if (!isBg) return null;
          const refLower = dress.ref.toLowerCase();
          const related = BLOG_POSTS.filter(p => p.relatedRefs && p.relatedRefs.some(r => r.toLowerCase() === refLower));
          if (!related.length) return null;
          return (
            <section style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px 0" }}>
              <h2 style={{ fontFamily: "var(--f-display)", fontSize: 24, fontWeight: 400, marginBottom: 20 }}>
                {T("Свързани статии", "Related articles", "Σχετικά άρθρα")}
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
                {related.slice(0, 3).map(post => (
                  <a key={post.id} href={blogPostPath(post)} onClick={e => { e.preventDefault(); setRoute(`blog/${post.slug || post.id}`); window.scrollTo(0, 0); }}
                    style={{ display: "block", padding: "16px 20px", background: "var(--surface)", borderRadius: 8, textDecoration: "none", color: "var(--ink)", transition: "box-shadow 0.2s" }}>
                    <div style={{ fontFamily: "var(--f-display)", fontSize: 15, fontWeight: 400, marginBottom: 6 }}>{post.title}</div>
                    <div style={{ fontSize: 13, color: "var(--ink-mute)", lineHeight: 1.5 }}>{post.excerpt?.slice(0, 100)}…</div>
                  </a>
                ))}
              </div>
            </section>
          );
        })()}
      </div>
      {lightboxIdx !== null && (
        <Lightbox imgs={galleryImgs} idx={lightboxIdx} setIdx={setLightboxIdx} label={heading} dress={dress} lang={lang} />
      )}
    </div>
  );
}

function Lightbox({ imgs, idx, setIdx, label, dress, lang }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setIdx(null);
      if (e.key === "ArrowRight") setIdx((idx + 1) % imgs.length);
      if (e.key === "ArrowLeft") setIdx((idx - 1 + imgs.length) % imgs.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="lightbox" onClick={() => setIdx(null)}>
      <button className="lightbox-close" onClick={() => setIdx(null)}>Close ×</button>
      <button className="lightbox-nav prev" onClick={(e) => { e.stopPropagation(); setIdx((idx - 1 + imgs.length) % imgs.length); }}>‹</button>
      <Img src={imgs[idx]} alt={dress ? getProductAlt(dress, lang || 'bg', idx) : label} style={{ aspectRatio: "3/4", height: "85vh", width: "auto" }} />
      <button className="lightbox-nav next" onClick={(e) => { e.stopPropagation(); setIdx((idx + 1) % imgs.length); }}>›</button>
      <div className="lightbox-counter">{(idx + 1).toString().padStart(2, "0")} / {imgs.length.toString().padStart(2, "0")}</div>
    </div>
  );
}

function WishlistPage({ lang, setRoute, favorites = [], toggleFavorite, goBooking }) {
  const t = i18n[lang];
  useSeo({
    title: lang === "bg" ? "Любими — моят списък булчински рокли" : lang === "el" ? "Αγαπημένα — τα νυφικά που αποθηκεύσατε" : "Wishlist — My Saved Wedding Dresses",
    description: lang === "bg" ? "Вашите запазени модели булчински рокли в Арети." : lang === "el" ? "Τα νυφικά που αποθηκεύσατε στην Areti." : "Your saved wedding dress styles at Areti.",
    url: "/wishlist", lang, noindex: true,
  });
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const favDresses = DRESSES.filter(d => favorites.includes(d.ref));

  const canSend = form.name && form.email && form.phone;

  if (sent) {
    return (
      <div className="page-enter">
        <div className="confirmation" style={{ padding: "120px var(--gutter)", textAlign: "center" }}>
          <div className="check">✓</div>
          <h2>{lang === "bg" ? "Запитването е изпратено" : lang === "el" ? "Το αίτημα στάλθηκε" : "Inquiry sent"} <em>·</em></h2>
          <p style={{ fontFamily: "var(--f-serif)", fontSize: 18, fontStyle: "italic", color: "var(--ink-soft)", marginTop: 16 }}>
            {lang === "bg" ? "Ще се свържем с вас до 24 часа." : lang === "el" ? "Θα επικοινωνήσουμε μαζί σας μέσα σε 24 ώρες." : "We'll get back to you within 24 hours."}
          </p>
          <button className="btn" style={{ marginTop: 36 }} onClick={() => setRoute("home")}>{lang === "bg" ? "Към началото →" : lang === "el" ? "Στην αρχική →" : "Go home →"}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <div className="collection-head">
        <div>
          <div className="t-eyebrow" style={{ marginBottom: 24 }}>— {lang === "bg" ? "Любими" : lang === "el" ? "Αγαπημένα" : "Wishlist"}</div>
          <h1>{lang === "bg" ? <>Избрани <em>рокли</em></> : lang === "el" ? <>Τα <em>αγαπημένα</em> μου</> : <>My <em>wishlist</em></>}</h1>
        </div>
        <div className="meta-stack">
          <div className="crumb">{favDresses.length}</div>
          <div className="count">{lang === "bg" ? "рокли" : lang === "el" ? "μοντέλα" : "styles"}</div>
        </div>
      </div>
      <div style={{ maxWidth: "var(--maxw)", margin: "0 auto", padding: "24px var(--gutter) 0" }}>
        <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 16, color: "var(--ink-soft)", maxWidth: 480 }}>
          {lang === "bg"
            ? "Запазените от вас рокли. Можете да запитате за всички наведнъж."
            : lang === "el" ? "Τα νυφικά που αποθηκεύσατε. Μπορείτε να ρωτήσετε για όλα μαζί."
            : "Your saved styles. You can inquire about all of them at once."}
        </p>
      </div>

      {favDresses.length === 0 ? (
        <div style={{ padding: "80px var(--gutter)", textAlign: "center" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--ink-mute)" strokeWidth="1.2" width="48" height="48" style={{ marginBottom: 24 }}>
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 18, color: "var(--ink-mute)" }}>
            {lang === "bg" ? "Все още нямате запазени рокли." : lang === "el" ? "Δεν έχετε αποθηκεύσει ακόμη νυφικά." : "No saved styles yet."}
          </p>
          <button className="btn" style={{ marginTop: 24 }} onClick={() => setRoute("collection")}>
            {lang === "bg" ? "Разгледай колекцията →" : lang === "el" ? "Δείτε τη συλλογή →" : "Browse collection →"}
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: "var(--maxw)", margin: "0 auto", padding: "0 var(--gutter) var(--s-10)" }}>
          <div className="wishlist-grid">
            {favDresses.map(d => {
              const name = `Style ${d.ref}`;
              const sil = lang === "bg" ? d.silhouette : d.silhouette_en;
              return (
                <div key={d.ref} className="wishlist-card">
                  <Img src={d.img} alt={getProductAlt(d, lang, 0)} className="wishlist-img" width={500} height={650} />
                  <div className="wishlist-card-info">
                    <div>
                      <div className="wishlist-card-name">{name}</div>
                      <div className="wishlist-card-meta">{sil}{d.fabric ? ` · ${localizeFabric(d.fabric, lang)}` : ""}</div>
                      {d.price > 0 && <div className="wishlist-card-price">{t.common.from} {d.price.toLocaleString(lang === "bg" ? "bg-BG" : "en-US")} {t.common.bgn}</div>}
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button className="btn btn-solid" style={{ flex: 1, padding: "10px 0", fontSize: 10 }} onClick={() => goBooking ? goBooking(d) : setRoute("booking")}>
                        {lang === "bg" ? "Запази проба" : lang === "el" ? "Δοκιμή" : "Book fitting"}
                      </button>
                      <button
                        className="wishlist-remove"
                        onClick={() => toggleFavorite && toggleFavorite(d.ref)}
                        aria-label={t.common.remove}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" width="14" height="14">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="wishlist-inquiry">
            <div className="t-eyebrow" style={{ marginBottom: 20 }}>— {lang === "bg" ? "Групово запитване" : lang === "el" ? "Ομαδικό αίτημα" : "Group inquiry"}</div>
            <h3>{lang === "bg" ? <>Попитайте за <em>всички наведнъж</em></> : lang === "el" ? <>Ρωτήστε για <em>όλα μαζί</em></> : <>Inquire about <em>all at once</em></>}</h3>
            <p style={{ fontFamily: "var(--f-serif)", fontStyle: "italic", fontSize: 15, color: "var(--ink-soft)", marginTop: 8, marginBottom: 32 }}>
              {lang === "bg"
                ? `Изпращате запитване за ${favDresses.length} рокл${favDresses.length === 1 ? "я" : "и"}. Ще се свържем и ще насрочим проба.`
                : `You're inquiring about ${favDresses.length} style${favDresses.length !== 1 ? "s" : ""}. We'll contact you to schedule fittings.`}
            </p>

            <div className="wishlist-selected-refs">
              {favDresses.map(d => (
                <span key={d.ref} className="wishlist-ref-pill">{t.common.ref_short} {d.ref}</span>
              ))}
            </div>

            <div className="fields-row" style={{ marginTop: 28 }}>
              <div className="field">
                <label>{lang === "bg" ? "Име" : lang === "el" ? "Όνομα" : "Name"}</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t.common.placeholder_name} />
              </div>
              <div className="field">
                <label>{lang === "bg" ? "Телефон" : lang === "el" ? "Τηλέφωνο" : "Phone"}</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+359 ..." />
              </div>
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="maria@example.com" />
            </div>
            <div className="field" style={{ marginTop: 16 }}>
              <label>{lang === "bg" ? "Допълнително" : lang === "el" ? "Σημειώσεις" : "Notes"}</label>
              <textarea rows="3" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder={lang === "bg" ? "Дата на сватбата, бюджет, въпроси..." : lang === "el" ? "Ημερομηνία γάμου, προϋπολογισμός, ερωτήσεις..." : "Wedding date, budget, questions..."} />
            </div>
            <button
              className="btn btn-solid"
              style={{ marginTop: 24, opacity: canSend ? 1 : 0.4 }}
              disabled={!canSend}
              onClick={() => {
                if (!canSend) return;
                const inquiry = {
                  id: Math.random().toString(36).slice(2,10) + Date.now().toString(36),
                  createdAt: new Date().toISOString(),
                  name: form.name,
                  email: form.email,
                  phone: form.phone,
                  notes: form.notes,
                  dressRefs: favDresses.map(d => d.ref),
                  status: "new",
                };
                try {
                  const existing = JSON.parse(localStorage.getItem("areti_inquiries") || "[]");
                  localStorage.setItem("areti_inquiries", JSON.stringify([...existing, inquiry]));
                } catch {}
                setSent(true);
              }}
            >
              {lang === "bg" ? "Изпрати запитването →" : "Send inquiry →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export { CollectionPage, ProductPage, WishlistPage };
