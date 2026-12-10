import { useState, useMemo } from 'react';
import { DRESSES, COLLECTIONS } from './data';
import { DressCard } from './home';
import { useSeo, breadcrumbSchema, faqSchema } from './seo';
import { withLang } from './router';

// =====================================================
//  DRESS FINDER QUIZ — "Открий своята рокля"
//
//  Free tool / engineering-as-marketing: a bride answers five questions and
//  gets real styles from our own catalogue, each linking to its product page.
//
//  Two jobs at once:
//   1. Lead gen — the result ends on a "book a fitting" CTA, and the answers
//      tell her (and us) which silhouette/collection she is drawn to.
//   2. SEO — it is an internal-linking hub into the product pages, which are
//      otherwise reachable only from the paginated grids. Contextual links
//      with descriptive anchors are exactly what those pages lack.
//
//  Everything runs client-side off the existing DRESSES data — no backend,
//  no storage, nothing to maintain.
// =====================================================

// Bulgarian keys (they match the data), with English display labels.
const SILHOUETTES = [
  { key: 'А-силует', slug: 'a-siluet',  en: 'A-line', el: 'γραμμή Α' },
  { key: 'Русалка',  slug: 'rusalka',   en: 'Mermaid', el: 'γοργόνα' },
  { key: 'Принцеса', slug: 'printsesa', en: 'Ball gown', el: 'πριγκίπισσα' },
];

// Each option carries the scoring weights it contributes. Keeping the weights
// in the data (rather than in branching code) makes the quiz easy to retune.
const QUESTIONS = [
  {
    id: 'silhouette',
    q_bg: 'Кой силует те привлича най-много?',
    q_en: 'Which silhouette draws you in most?',
    q_el: 'Ποια σιλουέτα σας τραβάει περισσότερο;',
    opts: [
      { v: 'А-силует', bg: 'А-силует — универсален и елегантен', en: 'A-line — versatile and elegant', el: 'Γραμμή Α — ευέλικτη και κομψή' },
      { v: 'Русалка',  bg: 'Русалка — подчертава извивките',      en: 'Mermaid — accentuates curves', el: 'Γοργόνα — τονίζει τις καμπύλες' },
      { v: 'Принцеса', bg: 'Принцеса — обемна, приказна пола',    en: 'Ball gown — full, fairy-tale skirt', el: 'Πριγκίπισσα — πλούσια, παραμυθένια φούστα' },
      { v: '',         bg: 'Още не съм решила',                   en: 'I haven\'t decided yet', el: 'Δεν έχω αποφασίσει ακόμη' },
    ],
  },
  {
    id: 'venue',
    q_bg: 'Каква ще бъде церемонията?',
    q_en: 'What kind of ceremony are you planning?',
    q_el: 'Τι τελετή σχεδιάζετε;',
    opts: [
      { v: 'church',      bg: 'Църковна или класическа в зала', en: 'Church or classic venue', el: 'Εκκλησία ή κλασική αίθουσα' },
      { v: 'outdoor',     bg: 'Изнесена на открито',            en: 'Outdoor ceremony', el: 'Σε εξωτερικό χώρο' },
      { v: 'destination', bg: 'На плаж или в чужбина',          en: 'Beach or destination wedding', el: 'Σε παραλία ή στο εξωτερικό' },
      { v: 'intimate',    bg: 'Камерна, с най-близките',        en: 'Intimate, close family only', el: 'Μικρή, μόνο με τους πιο κοντινούς' },
    ],
  },
  {
    id: 'fabric',
    q_bg: 'Коя материя ти допада?',
    q_en: 'Which fabric speaks to you?',
    q_el: 'Ποιο ύφασμα σας αρέσει;',
    opts: [
      { v: 'lace',       bg: 'Дантела — романтична и класическа', en: 'Lace — romantic and classic', el: 'Δαντέλα — ρομαντική και κλασική' },
      { v: 'tulle',      bg: 'Тюл — лек и въздушен',              en: 'Tulle — light and airy', el: 'Τούλι — ελαφρύ και αέρινο' },
      { v: 'satin',      bg: 'Сатен или микадо — гладък разкош',  en: 'Satin or mikado — smooth luxury', el: 'Σατέν ή μικάντο — λεία πολυτέλεια' },
      { v: 'beading',    bg: 'Бродерия и мъниста — блясък',       en: 'Embroidery and beading — sparkle', el: 'Κέντημα και χάντρες — λάμψη' },
      { v: '',           bg: 'Нямам предпочитание',               en: 'No preference', el: 'Δεν έχω προτίμηση' },
    ],
  },
  {
    id: 'budget',
    q_bg: 'Какъв бюджет предвиждаш за роклята?',
    q_en: 'What budget do you have in mind?',
    q_el: 'Τι προϋπολογισμό έχετε για το νυφικό;',
    opts: [
      { v: 'low',  bg: 'До 1 500 €',        en: 'Up to €1,500', el: 'Έως 1.500 €' },
      { v: 'mid',  bg: '1 500 – 2 500 €',   en: '€1,500 – €2,500', el: '1.500 – 2.500 €' },
      { v: 'high', bg: 'Над 2 500 €',       en: 'Over €2,500', el: 'Πάνω από 2.500 €' },
      { v: '',     bg: 'Още не съм сигурна', en: 'Not sure yet', el: 'Δεν είμαι σίγουρη ακόμη' },
    ],
  },
  {
    id: 'mood',
    q_bg: 'Какво усещане искаш да оставиш?',
    q_en: 'What impression do you want to leave?',
    q_el: 'Τι εντύπωση θέλετε να αφήσετε;',
    opts: [
      { v: 'classic',   bg: 'Класическа елегантност',   en: 'Classic elegance', el: 'Κλασική κομψότητα' },
      { v: 'drama',     bg: 'Драматична и запомняща се', en: 'Dramatic and memorable', el: 'Δραματική και αξέχαστη' },
      { v: 'romantic',  bg: 'Романтична и нежна',        en: 'Romantic and soft', el: 'Ρομαντική και τρυφερή' },
      { v: 'minimal',   bg: 'Изчистена и модерна',       en: 'Clean and modern', el: 'Λιτή και μοντέρνα' },
    ],
  },
];

// Maps answers → collection affinities. Prices per the public ranges.
const COLLECTION_HINT = {
  venue:  { destination: ['destination'], outdoor: ['destination', 'cosmobella'], church: ['demetrios', 'platinum'], intimate: ['cosmobella', 'demetrios'] },
  budget: { low: ['cosmobella', 'destination'], mid: ['demetrios', 'destination'], high: ['platinum', 'demetrios'] },
  mood:   { classic: ['demetrios'], drama: ['platinum', 'demetrios'], romantic: ['cosmobella', 'destination'], minimal: ['demetrios', 'cosmobella'] },
};

// Fabric answer → substrings to look for in the (English) fabric field.
const FABRIC_MATCH = {
  lace:    ['lace'],
  tulle:   ['tulle'],
  satin:   ['satin', 'mikado', 'dupione', 'taffeta'],
  beading: ['beading', 'beaded', 'embroidery', 'sparkl'],
};

function scoreDress(d, answers) {
  let score = 0;
  if (answers.silhouette && d.silhouette === answers.silhouette) score += 5;

  const fabricKeys = FABRIC_MATCH[answers.fabric] || [];
  const fabric = (d.fabric || '').toLowerCase();
  if (fabricKeys.some(k => fabric.includes(k))) score += 3;

  for (const key of ['venue', 'budget', 'mood']) {
    const wanted = (COLLECTION_HINT[key] || {})[answers[key]] || [];
    const idx = wanted.indexOf(d.collection);
    if (idx === 0) score += 2;
    else if (idx > 0) score += 1;
  }
  // Evening gowns are not bridal — keep them out of wedding-dress results.
  if (d.collection === 'evening') score -= 6;
  return score;
}

function pickMatches(answers, count = 6) {
  return DRESSES
    .map(d => ({ d, s: scoreDress(d, answers) }))
    .sort((a, b) => b.s - a.s || a.d.ref.localeCompare(b.d.ref))
    .slice(0, count)
    .map(x => x.d);
}

const QUIZ_FAQ = {
  bg: [
    { q: 'Как да избера булчинска рокля според фигурата си?', a: 'Започнете от силуета. А-силуетът е най-универсален и ласкае почти всяка фигура. Русалката подчертава извивките и е за булки, които искат чувствена визия. Принцесата акцентира талията и създава приказен обем. В салона можете да пробвате и трите, за да усетите разликата на живо.' },
    { q: 'Колко време преди сватбата да избера роклята?', a: 'Препоръчваме 8 до 12 месеца преди сватбата. Поръчка от Demetrios отнема 3–4 месеца, плюс 1–2 месеца за корекции. Ако времето е по-малко, разполагаме с модели в наличност, които коригираме за 2–3 седмици.' },
    { q: 'Колко струва булчинска рокля в Арети?', a: 'Цените са от 1 000 до 4 000 € според колекцията: Cosmobella 1 000–1 800 €, Destination Romance 1 200–2 000 €, Demetrios 1 500–2 800 € и Demetrios Platinum 2 500–4 000 €.' },
  ],
  en: [
    { q: 'How do I choose a wedding dress for my body type?', a: 'Start with the silhouette. The A-line is the most versatile and flatters almost every figure. The mermaid accentuates curves. The ball gown emphasises the waist and creates fairy-tale volume. You can try all three in the salon to feel the difference.' },
    { q: 'How far in advance should I choose my dress?', a: 'We recommend 8–12 months before the wedding. A Demetrios order takes 3–4 months, plus 1–2 months for alterations. On shorter timelines we have in-stock styles that can be altered in 2–3 weeks.' },
    { q: 'How much does a wedding dress cost at Areti?', a: 'Prices range from €1,000 to €4,000 by collection: Cosmobella €1,000–1,800, Destination Romance €1,200–2,000, Demetrios €1,500–2,800 and Demetrios Platinum €2,500–4,000.' },
  ],
  el: [
    { q: 'Πώς να επιλέξω νυφικό ανάλογα με τη σιλουέτα μου;', a: 'Ξεκινήστε από τη σιλουέτα. Η γραμμή Α είναι η πιο ευέλικτη και κολακεύει σχεδόν κάθε σωματότυπο. Η γοργόνα τονίζει τις καμπύλες. Η πριγκίπισσα τονίζει τη μέση και δίνει παραμυθένιο όγκο. Στο κατάστημα μπορείτε να δοκιμάσετε και τις τρεις για να νιώσετε τη διαφορά.' },
    { q: 'Πόσο νωρίς πριν από τον γάμο να επιλέξω νυφικό;', a: 'Προτείνουμε 8–12 μήνες πριν από τον γάμο. Η παραγγελία από τη Demetrios διαρκεί 3–4 μήνες, συν 1–2 μήνες για μεταποιήσεις. Αν ο χρόνος είναι λιγότερος, έχουμε μοντέλα σε απόθεμα που μεταποιούνται σε 2–3 εβδομάδες.' },
    { q: 'Πόσο κοστίζει ένα νυφικό στην Areti;', a: 'Οι τιμές είναι από 1.000 έως 4.000 € ανάλογα με τη συλλογή: Cosmobella 1.000–1.800 €, Destination Romance 1.200–2.000 €, Demetrios 1.500–2.800 € και Demetrios Platinum 2.500–4.000 €.' },
  ],
};
function QuizPage({ lang, setRoute, goProduct, goSilhouette, favorites = [], toggleFavorite }) {
  const isBg = lang === 'bg';
  const T = (bg, en, el) => (lang === 'el' ? el : isBg ? bg : en);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);

  useSeo({
    title: {
      bg: 'Коя булчинска рокля ти отива? — тест за силует | Арети',
      en: 'Which Wedding Dress Suits You? — Silhouette Quiz | Areti',
      el: 'Ποιο νυφικό σας ταιριάζει; — τεστ σιλουέτας | Areti',
    }[lang],
    description: {
      bg: 'Безплатен тест: 5 въпроса и виждате кои булчински рокли Demetrios подхождат на вашата фигура и бюджет — с реални модели от салон Арети, София.',
      en: 'Free quiz: answer 5 questions and see which Demetrios wedding dresses suit your figure, style and budget. Results show real styles from Areti salon in Sofia.',
      el: 'Δωρεάν τεστ: 5 ερωτήσεις και βλέπετε ποια νυφικά Demetrios ταιριάζουν στη σιλουέτα και τον προϋπολογισμό σας — με πραγματικά μοντέλα από την Areti, Σόφια.',
    }[lang],
    url: '/kviz',
    lang,
    keywords: T('как да избера булчинска рокля, булчинска рокля според фигурата, коя рокля ми отива, тест булчинска рокля',
      'how to choose a wedding dress, wedding dress for body type, bridal quiz',
      'πώς να επιλέξω νυφικό, νυφικό ανάλογα με τη σιλουέτα, τεστ νυφικού'),
    jsonLd: { '@graph': [
      breadcrumbSchema([
        { name: T('Начало', 'Home', 'Αρχική'), url: '/' },
        { name: T('Тест за рокля', 'Dress quiz', 'Τεστ νυφικού'), url: '/kviz' },
      ]),
      faqSchema((QUIZ_FAQ[lang] || QUIZ_FAQ.bg)),
    ]},
    jsonLdId: 'quiz',
  });

  const matches = useMemo(() => (done ? pickMatches(answers) : []), [done, answers]);
  const isPrerender = typeof window !== 'undefined' && window.__PRERENDER__;

  const choose = (id, v) => {
    const next = { ...answers, [id]: v };
    setAnswers(next);
    if (step + 1 < QUESTIONS.length) setStep(step + 1);
    else setDone(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const restart = () => { setAnswers({}); setStep(0); setDone(false); };

  const q = QUESTIONS[step];

  return (
    <div className="page-enter">
      <div className="collection-head">
        <div>
          <div className="t-eyebrow" style={{ marginBottom: 24 }}>
            {T('Начало / Тест за рокля', 'Home / Dress quiz', 'Αρχική / Τεστ νυφικού')}
          </div>
          <h1>
            {T(<>Коя булчинска рокля <em>ти отива?</em></>, <>Which wedding dress <em>suits you?</em></>, <>Ποιο νυφικό <em>σας ταιριάζει;</em></>)}
          </h1>
          <p className="collection-intro">
            {T('Отговорете на 5 кратки въпроса за силует, церемония, материя и бюджет — и ще ви покажем кои модели Demetrios от нашия салон в София подхождат най-добре. Тестът е безплатен и не изисква регистрация.',
              'Answer 5 short questions about silhouette, ceremony, fabric and budget — and we will show which Demetrios styles from our Sofia salon suit you best. Free, no sign-up needed.',
              'Απαντήστε σε 5 σύντομες ερωτήσεις για σιλουέτα, τελετή, ύφασμα και προϋπολογισμό — και θα σας δείξουμε ποια μοντέλα Demetrios από το κατάστημά μας στη Σόφια σας ταιριάζουν καλύτερα. Το τεστ είναι δωρεάν και δεν χρειάζεται εγγραφή.')}
          </p>
        </div>
      </div>

      <section className="quiz-wrap">
        {!done && (
          <div className="quiz-card">
            <div className="quiz-progress">
              {T(`Въпрос ${step + 1} от ${QUESTIONS.length}`, `Question ${step + 1} of ${QUESTIONS.length}`, `Ερώτηση ${step + 1} από ${QUESTIONS.length}`)}
              <span className="quiz-bar"><span style={{ width: `${((step) / QUESTIONS.length) * 100}%` }} /></span>
            </div>
            <h2 className="quiz-q">{T(q.q_bg, q.q_en, q.q_el)}</h2>
            <div className="quiz-opts">
              {q.opts.map(o => (
                <button key={o.bg} className="quiz-opt" onClick={() => choose(q.id, o.v)}>
                  {T(o.bg, o.en, o.el)}
                </button>
              ))}
            </div>
            {step > 0 && (
              <button className="btn btn-link quiz-back" onClick={() => setStep(step - 1)}>
                ← {T('Назад', 'Back', 'Πίσω')}
              </button>
            )}
          </div>
        )}

        {done && (
          <div className="quiz-results">
            <div className="sec-head" style={{ marginBottom: 32 }}>
              <h2>{T(<>Вашите <em>рокли</em></>, <>Your <em>matches</em></>, <>Τα νυφικά <em>σας</em></>)}</h2>
            </div>
            <p className="collection-intro" style={{ marginBottom: 40 }}>
              {T('Ето моделите, които най-добре отговарят на вашите отговори. Запазете час и ги пробвайте на живо — в салона можете да пробвате неограничен брой рокли.',
                'These styles best match your answers. Book a fitting and try them on — you can try as many dresses as you like in the salon.',
                'Αυτά είναι τα μοντέλα που ταιριάζουν καλύτερα στις απαντήσεις σας. Κλείστε ραντεβού και δοκιμάστε τα από κοντά — στο κατάστημα μπορείτε να δοκιμάσετε όσα νυφικά θέλετε.')}
            </p>
            <div className="dress-grid">
              {matches.map(d => (
                <DressCard
                  key={d.ref}
                  d={d}
                  lang={lang}
                  onClick={() => { goProduct && goProduct(d.ref); }}
                  isFav={favorites.includes(d.ref)}
                  toggleFavorite={toggleFavorite}
                />
              ))}
            </div>
            <div className="quiz-cta">
              <button className="btn btn-solid" onClick={() => setRoute('booking')}>
                {T('Запази час за проба', 'Book a fitting', 'Κλείστε ραντεβού για δοκιμή')} →
              </button>
              <button className="btn" onClick={restart}>
                {T('Повтори теста', 'Retake quiz', 'Κάντε ξανά το τεστ')}
              </button>
            </div>
          </div>
        )}

        {/* Always-present, crawlable context. Gives the page real content for
            Google (the quiz itself is interactive and invisible to crawlers)
            and links out to the silhouette + collection landing pages. */}
        <div className="quiz-seo">
          <h2>{T('Силуетите накратко', 'The silhouettes at a glance', 'Οι σιλουέτες με μια ματιά')}</h2>
          <div className="quiz-sil-grid">
            {SILHOUETTES.map(({ key: s, slug, en, el }) => {
              const n = DRESSES.filter(d => d.silhouette === s).length;
              const text = {
                'А-силует': T('Прилепнал корсаж, който плавно се разширява от талията. Най-универсалният силует — подхожда на почти всяка фигура.',
                  'A fitted bodice flowing out gently from the waist. The most versatile silhouette, flattering on almost every figure.',
                  'Εφαρμοστό μπούστο που ανοίγει απαλά από τη μέση. Η πιο ευέλικτη σιλουέτα — κολακεύει σχεδόν κάθε σωματότυπο.'),
                'Русалка': T('Приляга плътно до коляното и се разтваря в ефектен шлейф. За булки, които искат да подчертаят извивките си.',
                  'Fitted to the knee then opening into a striking train. For brides who want to accentuate their curves.',
                  'Εφαρμόζει μέχρι το γόνατο και ανοίγει σε μια εντυπωσιακή ουρά. Για νύφες που θέλουν να τονίσουν τις καμπύλες τους.'),
                'Принцеса': T('Прилепнал корсет и пищна, обемна пола. Класическата приказна визия за тържествена сватба.',
                  'A fitted corset with a full, voluminous skirt. The classic fairy-tale look for a grand wedding.',
                  'Εφαρμοστός κορσές και πλούσια, ογκώδης φούστα. Η κλασική παραμυθένια εμφάνιση για έναν επίσημο γάμο.'),
              }[s];
              return (
                <div key={s} className="quiz-sil">
                  <h3>
                    <a href={withLang(`/collection/silueti/${slug}`, lang)} onClick={(e) => { e.preventDefault(); goSilhouette && goSilhouette(slug); }}>
                      {T(`Булчински рокли ${s.toLowerCase()}`, `${en} wedding dresses`, `Νυφικά ${el}`)}
                    </a>
                  </h3>
                  <p>{text}</p>
                  <span className="quiz-sil-count">{n} {T('модела', 'styles', 'μοντέλα')}</span>
                </div>
              );
            })}
          </div>

          <h2 style={{ marginTop: 56 }}>{T('Разгледайте по колекция', 'Browse by collection', 'Δείτε ανά συλλογή')}</h2>
          <ul className="quiz-coll-links">
            {COLLECTIONS.filter(c => c.id !== 'evening').map(c => (
              <li key={c.id}>
                <a href={withLang(`/collection/${c.id}`, lang)} onClick={(e) => { e.preventDefault(); setRoute('collection'); }}>
                  {T(`Булчински рокли ${c.label}`, `${c.label} wedding dresses`, `Νυφικά ${c.label}`)}
                </a>
              </li>
            ))}
          </ul>

          <h2 style={{ marginTop: 56 }}>{T('Често задавани въпроси', 'Frequently asked questions', 'Συχνές ερωτήσεις')}</h2>
          <div className="quiz-faq">
            {(QUIZ_FAQ[lang] || QUIZ_FAQ.bg).map(({ q: question, a }) => (
              <details key={question} {...(isPrerender ? { open: true } : {})}>
                <summary>{question}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export { QuizPage };
