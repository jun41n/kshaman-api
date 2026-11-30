/**
 * prerender.mjs
 * Builds static SEO entry pages for the three active web services.
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = join(__dirname, "dist/public");
const baseTemplate = readFileSync(join(distDir, "index.html"), "utf-8")
  .replace(/\n<div id="prerender-seo"[\s\S]*?<\/script>/, "");

// These files belong to retired MBTI, tarot, pet, and blog products. Keep
// source history locally if needed, but do not publish them with the live site.
for (const legacyPath of ["blog", "pet-test", "images/tarot", "images/tarot-back.png", "tarot-blog.png", "posts.json"]) {
  rmSync(join(distDir, legacyPath), { recursive: true, force: true });
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * baseTemplate에서 <head> 메타를 교체하고,
 * #root 앞에 pre-rendered 콘텐츠를 삽입합니다.
 * React 앱이 마운트된 후 prerender 영역을 숨깁니다.
 */
function buildPage({ title, description, canonical, bodyHtml, ogImage, jsonLd, hreflangs = [], staticOnly = false, htmlLang }) {
  let html = baseTemplate;

  if (htmlLang) html = html.replace(/<html([^>]*)>/, `<html$1 lang="${htmlLang}">`);

  // <title> 교체
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);

  // description (Vite may format this meta tag across multiple lines)
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/?>/,
    `<meta name="description" content="${esc(description)}">`
  );
  if (!html.includes('<meta name="description"')) {
    html = html.replace("</head>", `<meta name="description" content="${esc(description)}">\n</head>`);
  }

  // canonical
  html = html.replace(
    /<link rel="canonical"[^>]*>/,
    `<link rel="canonical" href="${canonical}">`
  );
  if (!html.includes('rel="canonical"')) {
    html = html.replace("</head>", `<link rel="canonical" href="${canonical}">\n</head>`);
  }

  // OG tags — 기존 OG 태그 제거 후 재삽입
  html = html.replace(/<meta\s+property="og:[^"]*"[\s\S]*?\/?>\s*/g, "");
  html = html.replace(
    "</head>",
    `<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
</head>`
  );

  if (hreflangs.length) {
    html = html.replace("</head>", `${hreflangs.map(({ lang, href }) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join("\n")}\n</head>`);
  }

  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/?>/,
    `<meta name="twitter:title" content="${esc(title)}">`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/?>/,
    `<meta name="twitter:image" content="${ogImage}">`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/?>/,
    `<meta name="twitter:description" content="${esc(description)}">`
  );

  // The source template contains the root service schema. Replace it for every
  // generated route so crawlers do not see the past-life application on face
  // and palm URLs.
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
  );

  // pre-rendered 콘텐츠 + 숨김 스크립트
  const prerender = `
<div id="prerender-seo" style="display:${staticOnly ? "block" : "none"};max-width:768px;margin:0 auto;padding:24px 16px;font-family:sans-serif">
${bodyHtml}
</div>
<script>
(function(){
  if(${staticOnly ? "true" : "false"})return;
  var pre=document.getElementById('prerender-seo');
  if(!pre)return;
  var root=document.getElementById('root');
  if(!root)return;
  var ob=new MutationObserver(function(){
    if(root.children.length>0){pre.style.display='none';ob.disconnect();}
  });
  ob.observe(root,{childList:true});
  setTimeout(function(){if(root.children.length>0)pre.style.display='none';},3000);
})();
</script>`;

  html = html.replace('<div id="root">', `${prerender}\n<div id="root">`);
  return html;
}

/* ── / (AI past-life character test) ───────── */
{
  const html = buildPage({
    title: "AI 전생 테스트 | 조선시대 전생 직업 캐릭터 | MyTestType",
    description:
      "얼굴 사진 한 장으로 조선시대에 어떤 사람이었을지 재미있게 살펴보는 AI 전생 테스트입니다. 전생 직업 캐릭터와 얼굴 기반 전생 이미지를 문화·오락 목적으로 제공합니다.",
    canonical: "https://mytesttype.com/",
    ogImage: "https://mytesttype.com/past-life.png",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "MyTestType AI 전생 테스트",
      url: "https://mytesttype.com/",
      applicationCategory: "EntertainmentApplication",
      operatingSystem: "Any",
      description: "얼굴 사진을 바탕으로 조선시대 전생 직업 캐릭터와 창작 이미지를 살펴보는 문화·오락 목적의 AI 전생 테스트",
      inLanguage: ["ko", "en", "ja", "es", "pt", "fr"],
    },
    bodyHtml: `
<h1 style="font-size:1.7em;font-weight:900;margin:0 0 0.5em;color:#111">AI 전생 테스트</h1>
<p style="color:#555;margin-bottom:1.2em;line-height:1.7">얼굴 사진 한 장으로 조선시대에 나는 어떤 사람이었을지 재미있게 살펴보세요. 왕, 무사, 농사꾼, 대장장이 등 다양한 전생 직업 캐릭터와 얼굴 기반 창작 이미지를 확인할 수 있습니다.</p>
<p style="color:#555;line-height:1.7">결과는 역사적 사실이나 성격·운명을 판정하는 내용이 아니라 전통 문화를 바탕으로 한 오락용 참고 콘텐츠입니다.</p>`,
  });
  writeFileSync(join(distDir, "index.html"), html, "utf-8");
  console.log("✓  root/index.html");
}

/* ── /guide/* (search intent hubs) ─────────── */
const guidePages = [
  {
    slug: "past-life",
    title: "AI 전생 테스트와 조선시대 전생 직업 | MyTestType",
    description: "얼굴 사진으로 조선시대에 어떤 사람이었을지 살펴보는 AI 전생 테스트의 방식과 결과를 설명합니다.",
    answer: "AI 전생 테스트는 얼굴 사진에서 받은 인상과 전통 문화의 상징을 바탕으로 조선시대 전생 직업 캐릭터를 만들어 보는 오락용 콘텐츠입니다.",
    sections: ["전생 테스트는 정면 얼굴 사진을 바탕으로 여러 조선시대 직업 캐릭터 중 하나를 선택하고 짧은 이야기와 창작 이미지를 구성합니다.", "임금, 무사, 선비, 대장장이, 목수, 농사꾼 등 다양한 역할이 결과로 나올 수 있으며 보상 비교는 역사적 급여가 아닌 재미를 위한 비유입니다.", "결과는 실제 신분이나 성격을 판정하지 않으며 친구와 비교하고 현재의 나를 돌아보는 오락용 이야기로 이용합니다."],
    faqs: [["얼굴만으로 진짜 전생을 알 수 있나요?", "아니요. 사진과 전통 문화 상징을 바탕으로 만든 오락용 캐릭터 결과이며 실제 전생을 증명하거나 판정하지 않습니다."], ["전생 캐릭터 이미지는 무엇을 바탕으로 만드나요?", "사용자가 올린 얼굴 사진을 시각적 참고로 사용해 선택된 직업과 시대 분위기를 표현하는 창작 이미지로 만듭니다."]],
    cta: "AI 전생 테스트 시작",
    path: "/",
  },
  {
    slug: "face",
    title: "AI 관상 테스트와 얼굴 인상 읽기 | MyTestType",
    description: "사진 속 표정과 얼굴 특징을 전통 관상 문화의 언어로 살펴보는 AI 관상 테스트 안내입니다.",
    answer: "AI 관상 테스트는 사진에서 보이는 표정과 얼굴 특징을 관찰하고 전통 관상에서 사용하던 상징을 문화·오락용으로 풀어보는 서비스입니다.",
    sections: ["이마, 눈, 코, 입, 얼굴의 균형처럼 사진에서 관찰 가능한 요소를 나누어 살펴봅니다.", "관찰한 모습과 전통적 상징은 구분해서 설명하며 과학적 성격 진단이나 건강·재산 판단으로 사용하지 않습니다.", "정면 얼굴이 보이고 밝은 곳에서 찍은 사진이 적합하며 선글라스나 마스크는 피하는 것이 좋습니다."],
    faqs: [["사진으로 관상을 볼 수 있나요?", "사진에서 보이는 표정과 얼굴 특징을 관찰하는 것은 가능하지만, 그것으로 실제 성격이나 운명을 확정할 수는 없습니다."], ["관상 결과는 어떻게 활용하면 좋나요?", "첫인상과 자기표현을 돌아보는 참고 자료로 보고, 중요한 의사결정의 근거로 사용하지 않는 것이 좋습니다."]],
    cta: "AI 관상 테스트 시작",
    path: "/gwansang/",
  },
  {
    slug: "palm",
    title: "AI 손금 테스트와 생명선·두뇌선·감정선 안내 | MyTestType",
    description: "손바닥 사진으로 주요 손금과 전통 수상학 상징을 살펴보는 AI 손금 테스트 안내입니다.",
    answer: "AI 손금 테스트는 손바닥 사진에서 보이는 선과 형태를 관찰하고 생명선·두뇌선·감정선 등을 전통 수상학의 상징으로 설명하는 오락용 서비스입니다.",
    sections: ["생명선, 두뇌선, 감정선, 운명선, 재물선 등이 자주 언급되며 사진에 보이는 선의 형태를 조건부로 설명합니다.", "밝은 조명 아래 손바닥 전체를 정면으로 찍고 손가락과 손목이 잘리지 않게 촬영하면 좋습니다.", "손금 결과는 건강·수명·재산·미래를 예측하는 진단이 아니라 문화·오락용 해설입니다."],
    faqs: [["손바닥 사진만으로 손금을 볼 수 있나요?", "사진에서 선과 형태를 관찰할 수는 있지만, 결과는 전통 수상학을 바탕으로 한 오락용 참고이며 미래를 확정하지 않습니다."], ["손금 사진은 어떻게 찍어야 하나요?", "밝은 조명 아래 손바닥 전체를 정면으로 찍고, 손가락과 손목이 잘리지 않게 촬영하세요."]],
    cta: "AI 손금 테스트 시작",
    path: "/palm-reading/",
  },
  {
    slug: "saju",
    title: "AI 사주팔자와 생년월일 사주풀이 안내 | MyTestType",
    description: "생년월일과 출생 정보를 바탕으로 전통 사주팔자를 대화형으로 살펴보는 AI 점사 안내입니다.",
    answer: "AI 사주팔자는 입력한 출생 정보를 바탕으로 전통 명리학의 달력 요소와 상징을 대화형으로 설명하는 문화·오락용 서비스입니다.",
    sections: ["사주팔자는 출생 연·월·일·시를 네 기둥으로 보고 천간과 지지 같은 전통 달력 요소를 해석하는 방식입니다.", "입력한 출생 정보를 바탕으로 전통 상징, 관계·재물·일에 대한 참고 주제와 일상 질문을 제공합니다.", "사주 결과는 문화·오락용 참고이며 건강, 법률, 투자, 의료, 중요한 인생 결정을 대신하지 않습니다."],
    faqs: [["생년월일만으로 사주를 볼 수 있나요?", "서비스가 요구하는 출생 정보를 입력하면 전통 달력 요소를 계산해 오락용 해설을 제공합니다. 출생 시각을 모르면 일부 요소가 제한될 수 있습니다."], ["AI 사주와 전통 명리학은 같은가요?", "같지 않습니다. AI 사주는 전통 명리학의 용어와 상징을 참고해 대화형으로 설명하는 디지털 콘텐츠입니다."]],
    cta: "AI 사주팔자 시작",
    path: "/k-shaman/",
  },
];

for (const guide of guidePages) {
  const dir = join(distDir, "guide", guide.slug);
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
      mainEntity: guide.faqs.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
  };
  const html = buildPage({
    title: guide.title,
    description: guide.description,
    canonical: `https://mytesttype.com/guide/${guide.slug}/`,
    ogImage: "https://mytesttype.com/opengraph.jpg",
    hreflangs: [{ lang: "x-default", href: `https://mytesttype.com/guide/${guide.slug}/` }, { lang: "ko", href: `https://mytesttype.com/guide/${guide.slug}/` }, { lang: "en", href: `https://mytesttype.com/en/guide/${guide.slug}/` }, { lang: "ja", href: `https://mytesttype.com/ja/guide/${guide.slug}/` }, { lang: "es", href: `https://mytesttype.com/es/guide/${guide.slug}/` }, { lang: "pt-BR", href: `https://mytesttype.com/pt-br/guide/${guide.slug}/` }, { lang: "fr", href: `https://mytesttype.com/fr/guide/${guide.slug}/` }],
    jsonLd: [
      { "@context": "https://schema.org", "@type": "Article", headline: guide.title, description: guide.description, url: `https://mytesttype.com/guide/${guide.slug}/`, author: { "@type": "Organization", name: "MyTestType" } },
      faq,
    ],
    bodyHtml: `<h1 style="font-size:1.7em;font-weight:900;margin:0 0 .5em;color:#111">${guide.title.replace(" | MyTestType", "")}</h1><p style="color:#555;line-height:1.7">${guide.answer}</p><h2 style="font-size:1.25em;margin:1.3em 0 .4em;color:#111">이용 전 알아둘 점</h2>${guide.sections.map((section) => `<p style="color:#555;line-height:1.7">${section}</p>`).join("")}<h2 style="font-size:1.25em;margin:1.3em 0 .4em;color:#111">자주 묻는 질문</h2>${guide.faqs.map(([question, answer]) => `<h3 style="font-size:1em;margin:1em 0 .3em;color:#111">${question}</h3><p style="color:#555;line-height:1.7">${answer}</p>`).join("")}<p style="margin-top:1.4em"><a href="${guide.path}">${guide.cta}</a></p>`,
  });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
  console.log(`✓  guide/${guide.slug}/index.html`);
}

/* ── localized search pages ─────────────────── */
const localizedGuides = {
  en: {
    label: "Guide", faqTitle: "Frequently asked questions", related: "Related services", before: "What to know first",
    guides: {
      "past-life": { title: "AI Past-Life Test and Joseon-Era Roles", description: "Learn how an AI past-life test uses a face photo to create a playful Joseon-era character.", answer: "This entertainment experience turns visual impressions and traditional cultural symbols into a fictional Joseon-era occupation and character story.", sections: ["Upload a front-facing photo and the service creates a short story and original image around one of several historical roles.", "Possible roles include a ruler, warrior, scholar, blacksmith, carpenter, farmer and more. Reward comparisons are playful estimates, not historical payroll data.", "Use the result as a light story to compare with friends, not as a real claim about identity or personality."], faqs: [["Can a face photo prove a real past life?", "No. The result is a fictional entertainment character inspired by a photo and cultural symbols."], ["How is the character image made?", "Your photo is used as a visual reference for a creative scene matching the selected role and period."]], cta: "Start the AI past-life test" },
      face: { title: "AI Face Reading Test and First-Impression Guide", description: "Explore visible facial features and first impressions through the language of traditional Korean face-reading culture.", answer: "This AI face-reading experience observes visible expressions and features, then explains traditional symbols as cultural entertainment.", sections: ["The guide separates observable areas such as the forehead, eyes, nose, mouth and overall balance.", "It is not a scientific personality, health, wealth or career assessment; it is a cultural interpretation for reflection.", "A clear, front-facing photo in bright light works best. Avoid sunglasses or anything covering the face."], faqs: [["Can a photo determine my personality?", "No. A photo can show visible expressions and features, but it cannot confirm personality or fate."], ["How should I use the result?", "Use it as a playful prompt for thinking about first impressions and self-expression, not for important decisions."]], cta: "Start the AI face-reading test" },
      palm: { title: "AI Palm Reading Test: Life, Head and Heart Lines", description: "Learn how an AI palm-reading test observes major palm lines through traditional palmistry symbols.", answer: "This entertainment service observes visible palm lines and shapes, including life, head and heart lines, through traditional palmistry symbolism.", sections: ["Commonly discussed lines include the life, head, heart, fate, wealth and marriage lines.", "Photograph the entire palm from the front in bright light, with fingers and wrist visible.", "Palm reading does not diagnose health, lifespan, wealth or the future; it is a cultural and entertainment interpretation."], faqs: [["Can a palm photo predict my future?", "No. It can support a playful observation of visible lines, but it cannot confirm future events."], ["How do I take a palm photo?", "Use bright, even light and keep the whole palm, fingers and wrist inside the frame."]], cta: "Start the AI palm-reading test" },
      saju: { title: "AI Saju and Birth-Date Fortune Guide", description: "Explore Korean four-pillars concepts and birth information through an interactive AI fortune-reading experience.", answer: "AI Saju uses birth information and traditional calendar symbols to create an interactive cultural and entertainment reading.", sections: ["Saju considers the year, month, day and hour as four pillars using traditional heavenly stems and earthly branches.", "The result offers symbolic themes about current flow, relationships, work and money, plus questions for reflection.", "It is cultural entertainment, not medical, legal, investment or professional advice."], faqs: [["Can Saju use only a birth date?", "The service asks for the available birth information. Missing birth time may limit some traditional calendar elements."], ["Is AI Saju the same as traditional Myeongri practice?", "No. It is digital content that references traditional terms and symbols in a conversational format."]], cta: "Start the AI Saju reading" },
    }
  },
  ja: { label: "ガイド", faqTitle: "よくある質問", related: "関連サービス", before: "利用前に知っておくこと", answer: "写真や伝統文化の象徴をもとにした、気軽に楽しめる文化・エンタメ体験です。", sections: ["写真から見える特徴を観察し、テーマに合わせた短いストーリーを作ります。", "結果は文化的な象徴を使ったエンタメであり、性格・健康・財産・運命を断定するものではありません。", "明るく見やすい写真を用意し、結果は友達と比べながら楽しくご覧ください。"], faqs: [["結果は本当の運命を証明しますか？", "いいえ。写真と文化的な象徴から作るエンタメ用のキャラクター結果です。"], ["どんな写真を使えばよいですか？", "顔や手の全体が明るく見え、重要な部分が隠れていない写真がおすすめです。"]], guides: {} },
  es: { label: "Guía", faqTitle: "Preguntas frecuentes", related: "Servicios relacionados", before: "Antes de empezar", answer: "Es una experiencia cultural y de entretenimiento creada a partir de fotos y símbolos tradicionales.", sections: ["Observamos los rasgos visibles de la foto y creamos una breve historia según el tema elegido.", "El resultado es entretenimiento basado en símbolos culturales; no determina personalidad, salud, dinero ni destino.", "Usa una foto clara y luminosa, y comparte el resultado con amigos como una actividad divertida."], faqs: [["¿El resultado demuestra mi destino real?", "No. Es un personaje de entretenimiento creado a partir de una foto y referencias culturales."], ["¿Qué foto debo usar?", "Elige una foto clara, bien iluminada y sin cubrir las partes importantes del rostro o la mano."]], guides: {} },
  "pt-br": { label: "Guia", faqTitle: "Perguntas frequentes", related: "Serviços relacionados", before: "Antes de começar", answer: "É uma experiência cultural e de entretenimento criada a partir de fotos e símbolos tradicionais.", sections: ["Observamos os traços visíveis da foto e criamos uma breve história de acordo com o tema escolhido.", "O resultado é entretenimento baseado em símbolos culturais; não determina personalidade, saúde, dinheiro ou destino.", "Use uma foto clara e bem iluminada e compartilhe o resultado com amigos por diversão."], faqs: [["O resultado prova meu destino real?", "Não. É um personagem de entretenimento criado a partir de uma foto e referências culturais."], ["Que foto devo usar?", "Escolha uma foto clara, bem iluminada e sem esconder partes importantes do rosto ou da mão."]], guides: {} },
  fr: { label: "Guide", faqTitle: "Questions fréquentes", related: "Services associés", before: "À savoir avant de commencer", answer: "Il s'agit d'une expérience culturelle et ludique créée à partir de photos et de symboles traditionnels.", sections: ["Nous observons les éléments visibles de la photo et créons une courte histoire selon le thème choisi.", "Le résultat est un divertissement culturel : il ne détermine ni la personnalité, ni la santé, ni l'argent, ni le destin.", "Utilisez une photo claire et lumineuse, puis comparez le résultat avec vos amis pour vous amuser."], faqs: [["Le résultat prouve-t-il mon vrai destin ?", "Non. Il s'agit d'un personnage ludique créé à partir d'une photo et de références culturelles."], ["Quelle photo dois-je utiliser ?", "Choisissez une photo nette, bien éclairée, sans cacher les éléments importants du visage ou de la main."]], guides: {} },
};

// The English source above is the canonical translation set. These compact
// localized summaries keep every indexable page useful while the full product
// UI remains available in the user's selected language.
const localizedFallback = {
  ja: { title: ["AI前世テストと朝鮮時代の職業", "AI観相テストと第一印象ガイド", "AI手相テスト：生命線・頭脳線・感情線", "AI四柱推命と生年月日占いガイド"], cta: ["AI前世テストを始める", "AI観相テストを始める", "AI手相テストを始める", "AI四柱推命を始める"] },
  es: { title: ["Test de vida pasada con IA y oficios de Joseon", "Test de lectura facial con IA y primeras impresiones", "Test de quiromancia con IA: líneas de la vida y más", "Guía de Saju con IA y fecha de nacimiento"], cta: ["Comenzar el test de vida pasada", "Comenzar la lectura facial", "Comenzar la lectura de la palma", "Comenzar la lectura de Saju"] },
  "pt-br": { title: ["Teste de vida passada com IA e profissões de Joseon", "Teste de leitura facial com IA e primeiras impressões", "Teste de quiromancia com IA: linhas da mão", "Guia de Saju com IA e data de nascimento"], cta: ["Começar o teste de vida passada", "Começar a leitura facial", "Começar a leitura da palma", "Começar a leitura de Saju"] },
  fr: { title: ["Test de vie antérieure par IA et métiers de Joseon", "Test de lecture du visage par IA et première impression", "Test de chiromancie par IA : lignes de la main", "Guide du Saju par IA et date de naissance"], cta: ["Commencer le test de vie antérieure", "Commencer la lecture du visage", "Commencer la lecture de la paume", "Commencer la lecture du Saju"] },
};
const enGuides = localizedGuides.en.guides;
const guideOrder = ["past-life", "face", "palm", "saju"];
for (const [locale, copy] of Object.entries(localizedGuides)) {
  for (const [index, slug] of guideOrder.entries()) {
    const source = enGuides[slug];
    const translated = locale === "en" ? source.title : localizedFallback[locale].title[index];
    const langGuide = { ...source, path: guidePages[index].path, title: translated, description: locale === "en" ? source.description : `${translated}. ${localizedGuides[locale].answer}`, cta: locale === "en" ? source.cta : localizedFallback[locale].cta[index], answer: locale === "en" ? source.answer : localizedGuides[locale].answer, sections: locale === "en" ? source.sections : localizedGuides[locale].sections, faqs: locale === "en" ? source.faqs : localizedGuides[locale].faqs };
    const canonical = `https://mytesttype.com/${locale}/guide/${slug}/`;
    const hreflangs = [{ lang: "x-default", href: `https://mytesttype.com/guide/${slug}/` }, { lang: "ko", href: `https://mytesttype.com/guide/${slug}/` }, { lang: "en", href: `https://mytesttype.com/en/guide/${slug}/` }, ...["ja", "es", "pt-BR", "fr"].map((lang) => ({ lang, href: `https://mytesttype.com/${lang.toLowerCase() === "pt-br" ? "pt-br" : lang}/guide/${slug}/` }))];
    const faq = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: locale, mainEntity: langGuide.faqs.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };
    const html = buildPage({ title: langGuide.title, description: langGuide.description, canonical, ogImage: "https://mytesttype.com/opengraph.jpg", staticOnly: true, htmlLang: locale === "pt-br" ? "pt-BR" : locale, hreflangs, jsonLd: [{ "@context": "https://schema.org", "@type": "Article", headline: langGuide.title, description: langGuide.description, url: canonical, inLanguage: locale, author: { "@type": "Organization", name: "MyTestType" } }, faq], bodyHtml: `<h1>${langGuide.title}</h1><p>${langGuide.answer}</p><h2>${copy.before}</h2>${langGuide.sections.map((section) => `<p>${section}</p>`).join("")}<h2>${copy.faqTitle}</h2>${langGuide.faqs.map(([question, answer]) => `<h3>${question}</h3><p>${answer}</p>`).join("")}<p><a href="${langGuide.path}">${langGuide.cta}</a></p>` });
    const dir = join(distDir, locale, "guide", slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), html, "utf-8");
  }
}

/* ── search-intent entry pages ───────────────── */
const intentPages = [
  { slug: "past-life/free-test", title: "무료 AI 전생 테스트 | 내 얼굴은 조선시대 어떤 사람이었을까?", description: "얼굴 사진으로 조선시대 전생 직업을 재미있게 확인하는 무료 AI 전생 테스트 안내입니다.", hook: "왕이었을까, 무사였을까? 아니면 궁궐에서 제일 바쁜 사람이었을까?", body: "사진 한 장을 올리면 얼굴 인상을 바탕으로 임금, 무사, 선비, 농사꾼, 대장장이 등 다양한 전생 캐릭터를 만들어 봅니다.", cta: "내 전생 확인하기", image: "/past-life.png", path: "/" },
  { slug: "past-life/king-or-warrior", title: "나는 왕이었을까 무사였을까? | 전생 테스트", description: "왕, 무사, 책사 중 나에게 어울리는 조선시대 전생 역할을 알아보는 테스트 안내입니다.", hook: "카리스마가 왕의 것인지, 칼을 잡은 무사의 것인지 확인해 보세요.", body: "결과에는 직업뿐 아니라 당시의 역할, 생활 방식, 보상과 현재 가치에 대한 재미있는 비교가 함께 나옵니다.", cta: "왕과 무사 중 확인하기", image: "/past-life.png", path: "/" },
  { slug: "past-life/joseon-careers", title: "조선시대 직업 테스트 | 내 전생 직업은 무엇이었을까?", description: "조선시대에 실제로 존재했던 다양한 직업을 바탕으로 전생 직업을 알아보는 콘텐츠입니다.", hook: "양반만 있는 전생은 재미없죠. 대장장이, 농사꾼, 무수리도 결과가 됩니다.", body: "임금과 무사부터 대장장이, 목수, 어부, 광대, 농사꾼까지 폭넓은 직업군에서 나와 어울리는 역할을 찾아봅니다.", cta: "내 전생 직업 찾기", image: "/past-life.png", path: "/" },
  { slug: "past-life/face-character", title: "얼굴로 보는 전생 캐릭터 | AI 전생 이미지 만들기", description: "내 얼굴을 바탕으로 조선시대 전생 캐릭터 이미지를 만들어 보는 방법을 소개합니다.", hook: "내 얼굴에 임금 옷을 입히면 어울릴까, 대장장이 복장이 더 자연스러울까?", body: "사진을 시각적 참고로 사용해 선택된 전생 직업과 시대 분위기를 표현한 창작 이미지를 확인할 수 있습니다.", cta: "내 얼굴로 전생 만들기", image: "/past-life.png", path: "/" },
  { slug: "past-life/result-guide", title: "전생 테스트 결과는 어떻게 나오나요?", description: "AI 전생 테스트에서 직업, 보상, 생활 방식과 얼굴 기반 이미지를 어떻게 확인하는지 안내합니다.", hook: "직업 이름 하나로 끝나지 않습니다. 당시 보상과 생활 방식까지 펼쳐집니다.", body: "결과 카드에는 전생 직업, 한 줄 캐릭터 설명, 당시 보상, 재미를 위한 현대 가치 환산과 얼굴 기반 창작 이미지가 표시됩니다.", cta: "전생 결과 직접 확인하기", image: "/past-life.png", path: "/" },
  { slug: "face/free-test", title: "무료 AI 관상 테스트 | 사진으로 보는 첫인상", description: "얼굴 사진으로 표정과 인상을 살펴보는 무료 AI 관상 테스트 안내입니다.", hook: "차가워 보인다는 말을 들었나요? 아니면 처음부터 편하다는 말을 듣나요?", body: "사진 속 이마, 눈, 코, 입과 전체적인 균형을 관찰하고 전통 관상 문화의 언어로 재미있게 풀어봅니다.", cta: "내 관상 확인하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/first-impression", title: "얼굴 첫인상 테스트 | AI 관상으로 알아보기", description: "사진 속 얼굴에서 느껴지는 첫인상과 분위기를 AI 관상 방식으로 살펴보는 콘텐츠입니다.", hook: "처음 만난 사람은 내 얼굴에서 무엇을 먼저 느낄까요?", body: "편안함, 신뢰감, 카리스마처럼 사진에서 느껴지는 인상 키워드를 문화·오락 관점에서 확인합니다.", cta: "내 첫인상 읽어보기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/eyes", title: "눈 관상 테스트 | 눈매로 보는 인상과 분위기", description: "눈매와 표정에서 느껴지는 인상을 전통 관상 문화의 상징으로 살펴봅니다.", hook: "눈빛 하나로 분위기가 달라 보이는 이유가 궁금하다면?", body: "눈매의 인상과 표정에서 느껴지는 분위기를 관찰하되, 실제 성격이나 운명을 확정하지 않는 오락용 해설로 제공합니다.", cta: "내 얼굴 전체 분석하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/nose", title: "코 관상 테스트 | 얼굴 중심에서 보는 인상", description: "코의 형태와 얼굴 균형을 전통 관상 문화의 언어로 살펴보는 안내입니다.", hook: "얼굴의 중심이 주는 인상은 생각보다 강할 수 있습니다.", body: "코의 모양만 단정적으로 판단하지 않고 눈·입·얼굴 전체의 조화와 함께 가볍게 해석합니다.", cta: "내 관상 전체 확인하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/result-guide", title: "관상 테스트 결과는 어떻게 나오나요?", description: "AI 관상 테스트의 인상 유형과 상세 결과 항목을 미리 알아보는 안내입니다.", hook: "내 얼굴을 한 문장으로 표현하면 어떤 말이 나올까요?", body: "인상 유형, 종합 총평, 재물 습관, 관계 인상과 얼굴 요소별 해설을 결과 카드에서 확인할 수 있습니다.", cta: "내 관상 결과 보기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "past-life/jobs", title: "전생 직업 종류 총정리 | 왕부터 노비까지", description: "조선시대 전생 테스트에서 만날 수 있는 다양한 직업과 역할을 재미있게 소개합니다.", hook: "왕만 전생이었을까요? 궁궐 밖에도 주인공은 많았습니다.", body: "임금, 왕실 책사, 무사, 궁수, 선비, 대장장이, 목수, 농사꾼, 어부, 광대와 무수리까지 다양한 역할이 결과가 될 수 있습니다.", cta: "내 전생 직업 알아보기", image: "/past-life.png", path: "/" },
  { slug: "past-life/salary", title: "조선시대 직업별 급여와 현대 가치 | 전생 테스트", description: "전생 직업별 당시 보상과 재미를 위한 현대 생활력 환산을 살펴봅니다.", hook: "내 전생 월급은 쌀 몇 가마니였을까요?", body: "결과 카드에서 직업별 보상과 현대 생활력 환산을 보여주며, 역사적 급여 통계가 아닌 재미를 위한 비교임을 안내합니다.", cta: "내 전생 보상 확인하기", image: "/past-life.png", path: "/" },
  { slug: "past-life/image-generation", title: "얼굴 사진으로 전생 이미지 만들기 | AI 캐릭터", description: "촬영한 얼굴 사진을 바탕으로 전생 직업 캐릭터 이미지를 만드는 과정을 소개합니다.", hook: "내 얼굴에 왕관을 씌우면 진짜 어울릴까요?", body: "사진을 시각적 참고로 사용해 선택된 직업의 복장과 시대 분위기를 담은 창작 이미지를 결과 카드에 보여줍니다.", cta: "내 전생 이미지 만들기", image: "/past-life.png", path: "/" },
  { slug: "past-life/share", title: "전생 테스트 결과 공유하기 | 친구와 비교", description: "AI 전생 결과 카드와 직업 캐릭터 이미지를 친구와 공유하는 방법을 안내합니다.", hook: "친구는 왕인데 나는 대장장이? 결과를 비교해 보세요.", body: "결과 카드에는 직업명과 설명, 얼굴 기반 이미지가 담기며 SNS 공유 버튼으로 친구에게 결과를 보낼 수 있습니다.", cta: "전생 결과 만들어 공유하기", image: "/past-life.png", path: "/" },
  { slug: "past-life/modern-value", title: "전생 급여 현대 가치 환산 | 재미로 보는 조선시대 보상", description: "전생 직업의 당시 보상과 현대 생활력 환산을 재미있게 비교하는 안내입니다.", hook: "쌀과 품삯으로 받던 보상, 지금 돈으로 바꾸면 얼마일까요?", body: "직업별 보상은 역사적 급여를 확정하는 자료가 아니라 결과를 더 재미있게 비교하기 위한 생활력 환산 콘텐츠입니다.", cta: "내 전생 보상 알아보기", image: "/past-life.png", path: "/" },
  { slug: "face/wealth", title: "재물운 관상 테스트 | 얼굴 인상으로 보는 돈 습관", description: "얼굴 사진에서 느껴지는 인상과 전통 관상 속 재물 상징을 오락용으로 살펴봅니다.", hook: "돈이 들어오면 바로 쓰는 얼굴일까요, 차곡차곡 모으는 얼굴일까요?", body: "결과에서는 재물운을 단정하지 않고, 사진에서 보이는 인상과 전통적 상징을 바탕으로 재미있는 소비·저축 습관 이야기를 제공합니다.", cta: "내 재물 인상 확인하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/relationship", title: "연애 관상 테스트 | 첫인상과 관계 분위기", description: "얼굴 사진으로 느껴지는 부드러움과 신뢰감 등 관계 인상을 살펴보는 안내입니다.", hook: "처음 만난 사람에게 나는 편한 사람일까요, 신비로운 사람일까요?", body: "관계 인상과 표현 방식을 문화·오락 관점에서 풀어보며 실제 연애 성향이나 운명을 확정하지 않습니다.", cta: "내 관계 인상 알아보기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/mouth", title: "입 관상 테스트 | 말투와 표정의 인상", description: "입 모양과 표정에서 느껴지는 표현의 분위기를 전통 관상 문화로 살펴봅니다.", hook: "말하지 않아도 표정에서 먼저 전해지는 인상이 있을까요?", body: "입 주변 표정과 얼굴 전체의 조화를 관찰하고, 표현력·친근함 같은 인상 키워드로 재미있게 해설합니다.", cta: "내 인상 분석하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/photo-tips", title: "관상 사진 잘 찍는 법 | AI 분석용 얼굴 사진", description: "AI 관상 테스트에 적합한 얼굴 사진 촬영 조건과 피해야 할 사진을 안내합니다.", hook: "사진 한 장이 결과를 바꿀 수 있습니다. 이렇게 찍어 보세요.", body: "정면 얼굴, 밝은 조명, 선글라스와 마스크가 없는 사진이 좋으며 얼굴이 너무 작거나 흔들린 사진은 피하는 것이 좋습니다.", cta: "좋은 사진으로 관상 보기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "face/share", title: "관상 테스트 결과 공유하기 | 내 인상 카드 만들기", description: "AI 관상 결과 카드와 인상 키워드를 SNS로 공유하는 방법을 안내합니다.", hook: "친구가 보는 내 첫인상과 내가 생각한 내 모습은 같을까요?", body: "인상 유형과 종합 총평, 재물·관계·눈·코·입 인상 해설을 결과 카드로 확인하고 친구와 비교할 수 있습니다.", cta: "내 관상 결과 공유하기", image: "/gwansang.png", path: "/gwansang/" },
  { slug: "palm/photo-guide", title: "손금 사진 찍는 법 | AI 손바닥 분석 준비하기", description: "AI 손금 테스트에 적합한 손바닥 사진 조건과 촬영 방법을 안내합니다.", hook: "손금은 선명하게, 손바닥 전체는 화면 안에 들어오게 찍어 보세요.", body: "밝고 고른 조명에서 손가락과 손목까지 보이도록 손바닥을 정면으로 촬영하면 주요 선을 관찰하기 쉽습니다.", cta: "손바닥 사진으로 손금 보기", image: "/palm-lines.png", path: "/palm-reading/" },
  { slug: "palm/life-line", title: "생명선 손금 테스트 | 선의 모양과 전통적 상징", description: "생명선의 위치와 형태를 전통 손금 문화의 상징으로 살펴보는 안내입니다.", hook: "생명선이 짧다고 수명이 짧다는 뜻일까요?", body: "생명선은 엄지 주변을 감싸는 선으로 자주 설명되지만, 길이만으로 수명이나 건강을 판단할 수는 없습니다. 사진에 보이는 형태를 오락용으로 해석합니다.", cta: "내 생명선 확인하기", image: "/palm-lines.png", path: "/palm-reading/" },
  { slug: "palm/head-line", title: "두뇌선 손금 테스트 | 생각하는 방식과 전통 해석", description: "두뇌선의 방향과 흐름을 전통 손금 문화의 언어로 가볍게 살펴봅니다.", hook: "나는 현실형일까요, 상상력이 풍부한 사람일까요?", body: "두뇌선은 손바닥 가운데를 가로지르는 선으로 자주 언급됩니다. 선의 방향과 굴곡을 관찰해 사고방식에 대한 상징적 이야기를 제공합니다.", cta: "내 두뇌선 알아보기", image: "/palm-lines.png", path: "/palm-reading/" },
  { slug: "palm/heart-line", title: "감정선 손금 테스트 | 연애와 관계 인상 보기", description: "감정선의 모양을 전통 손금 상징으로 살펴보는 AI 손금 안내입니다.", hook: "마음이 먼저 움직이는 사람일까요, 천천히 믿는 사람일까요?", body: "감정선은 손가락 아래쪽을 가로지르는 선으로 설명되며, 관계와 표현 방식에 대한 가벼운 상징 해설에 활용됩니다.", cta: "내 감정선 확인하기", image: "/palm-lines.png", path: "/palm-reading/" },
  { slug: "palm/wealth-line", title: "재물선 손금 테스트 | 돈 습관을 재미로 알아보기", description: "재물선과 손바닥의 인상을 전통 손금 문화의 상징으로 살펴봅니다.", hook: "모으는 손일까요, 쓰면서 기회를 만드는 손일까요?", body: "재물선은 손바닥의 여러 세로선과 주변 형태를 함께 보는 방식으로 소개됩니다. 결과는 재산이나 수입을 예측하지 않는 오락용 해설입니다.", cta: "내 재물선 살펴보기", image: "/palm-lines.png", path: "/palm-reading/" },
  { slug: "saju/free-test", title: "무료 AI 사주팔자 테스트 | 생년월일로 알아보기", description: "생년월일과 출생 정보를 바탕으로 AI 사주팔자를 무료로 살펴보는 방법을 안내합니다.", hook: "내 사주에는 어떤 기운과 이야기가 담겨 있을까요?", body: "출생 정보를 입력하면 전통 명리학의 용어와 상징을 참고한 대화형 점사를 문화·오락 관점에서 확인할 수 있습니다.", cta: "무료 사주팔자 시작하기", image: "/myeongri.png", path: "/k-shaman/" },
  { slug: "saju/love", title: "사주 연애운 테스트 | 관계 흐름을 재미로 보기", description: "사주에서 말하는 관계와 연애 주제를 AI 대화형 콘텐츠로 살펴봅니다.", hook: "나는 어떤 사람에게 마음이 끌리고, 어떤 관계에서 편안할까요?", body: "출생 정보를 바탕으로 관계와 소통에 관한 전통적 상징을 풀어보지만, 특정 인연이나 미래를 확정하지는 않습니다.", cta: "내 사주 연애운 보기", image: "/myeongri.png", path: "/k-shaman/" },
  { slug: "saju/career", title: "사주 직업운 테스트 | 나에게 맞는 일의 분위기", description: "사주에서 말하는 일과 역할의 상징을 AI 콘텐츠로 가볍게 살펴봅니다.", hook: "앞에서 이끄는 일과 깊이 파고드는 일 중 무엇이 더 어울릴까요?", body: "사주 용어와 출생 정보를 바탕으로 일의 방식과 강점에 대한 참고 이야기를 제공하며, 진로를 대신 결정하지 않습니다.", cta: "내 사주 직업운 보기", image: "/myeongri.png", path: "/k-shaman/" },
  { slug: "saju/wealth", title: "사주 재물운 테스트 | 돈을 대하는 흐름 알아보기", description: "사주에서 말하는 재물과 생활 흐름을 오락용 AI 해설로 살펴봅니다.", hook: "나는 기회를 크게 잡는 편일까요, 차곡차곡 쌓는 편일까요?", body: "재물과 생활 습관에 관한 전통적 상징을 현재의 질문과 연결해 설명하지만 투자·수입·재산을 예측하거나 보장하지 않습니다.", cta: "내 사주 재물운 보기", image: "/myeongri.png", path: "/k-shaman/" },
  { slug: "saju/how-to", title: "사주 보는 법과 생년월일 입력 방법 | AI 사주 안내", description: "AI 사주팔자 이용에 필요한 생년월일과 출생 정보, 결과 읽는 법을 설명합니다.", hook: "사주를 처음 보는 사람도 입력부터 결과까지 쉽게 따라 할 수 있습니다.", body: "생년월일과 가능한 출생 시각을 입력하고, 결과에서는 천간·지지와 오행 같은 전통 용어를 일상적인 표현으로 확인합니다.", cta: "AI 사주팔자 시작하기", image: "/myeongri.png", path: "/k-shaman/" },
];
for (const page of intentPages) {
  const canonical = `https://mytesttype.com/guide/${page.slug}/`;
  const html = buildPage({ title: page.title, description: page.description, canonical, htmlLang: "ko", staticOnly: true, ogImage: `https://mytesttype.com${page.image}`, hreflangs: [{ lang: "x-default", href: canonical }, { lang: "ko", href: canonical }], jsonLd: [{ "@context": "https://schema.org", "@type": "Article", headline: page.title, description: page.description, url: canonical, inLanguage: "ko", author: { "@type": "Organization", name: "MyTestType" } }], bodyHtml: `<img src="${page.image}" alt="${page.title}" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin-bottom:20px"><h1>${page.title}</h1><p style="font-size:1.15em;font-weight:700;color:#6b2d1a">${page.hook}</p><p>${page.body}</p><p style="margin-top:1.5em"><a href="${page.path}">${page.cta}</a></p>` });
  const dir = join(distDir, "guide", page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
}

/* ── international culture entry pages ───────────────── */
const culturePages = [
  { locale: "en", slug: "korean-past-life", title: "Korean Past Life Test | Which Joseon-Era Character Were You?", description: "Discover a playful Korean past-life character inspired by Joseon-era culture, traditional roles and your photo.", hook: "Were you a king, warrior, court cook or blacksmith in Joseon?", body: "Upload a clear face photo and explore a fictional Joseon-era role with a Korean hanji-inspired result card. Your face is used as a visual reference for a creative character image, not as proof of identity or destiny.", cta: "Try the Korean past-life test", culture: "Learn about Joseon roles, hanbok-inspired styling, palace life and traditional Korean visual motifs while comparing your result with friends." },
  { locale: "ja", slug: "korean-past-life", title: "韓国前世テスト｜朝鮮時代ならどんな人物？", description: "韓国の朝鮮時代の文化や職業をもとに、写真から楽しく前世キャラクターを作るテストです。", hook: "王様、武士、宮廷料理人、それとも鍛冶職人？", body: "顔写真を参考に、韓紙を思わせる結果カードと朝鮮時代の創作キャラクターを作ります。実際の身分や運命を証明するものではなく、文化・エンタメ体験です。", cta: "韓国前世テストを試す", culture: "韓服風の衣装、宮殿、職人の仕事など、韓国の伝統的な雰囲気を友達と比べながら楽しめます。" },
  { locale: "es", slug: "vida-pasada-coreana", title: "Test de vida pasada coreana | ¿Qué personaje de Joseon serías?", description: "Descubre un personaje ficticio inspirado en la cultura coreana y los oficios de la era Joseon a partir de tu foto.", hook: "¿Rey, guerrero, cocinero de palacio o herrero?", body: "Sube una foto clara y explora un personaje creativo de Joseon con una tarjeta inspirada en el hanji coreano. La foto es una referencia visual para una experiencia de entretenimiento, no una prueba de identidad o destino.", cta: "Probar el test de vida pasada coreana", culture: "Conoce de forma ligera los roles de Joseon, los palacios, la ropa inspirada en el hanbok y los motivos tradicionales coreanos." },
  { locale: "pt-br", slug: "vida-passada-coreana", title: "Teste de vida passada coreana | Qual personagem de Joseon você seria?", description: "Descubra um personagem fictício inspirado na cultura coreana e nos ofícios da era Joseon a partir da sua foto.", hook: "Rei, guerreiro, cozinheiro do palácio ou ferreiro?", body: "Envie uma foto nítida e explore um personagem criativo de Joseon em um cartão inspirado no hanji coreano. A foto é apenas uma referência visual para entretenimento, não uma prova de identidade ou destino.", cta: "Experimentar o teste de vida passada coreana", culture: "Conheça de forma divertida os papéis de Joseon, palácios, roupas inspiradas no hanbok e símbolos visuais tradicionais da Coreia." },
  { locale: "fr", slug: "vie-anterieure-coreenne", title: "Test de vie antérieure coréenne | Quel personnage de Joseon seriez-vous ?", description: "Découvrez un personnage fictif inspiré de la culture coréenne et des métiers de l'époque Joseon à partir de votre photo.", hook: "Roi, guerrier, cuisinier du palais ou forgeron ?", body: "Envoyez une photo nette et explorez un personnage créatif de Joseon dans une carte inspirée du hanji coréen. La photo sert uniquement de référence visuelle pour le divertissement, pas de preuve d'identité ou de destin.", cta: "Essayer le test de vie antérieure coréenne", culture: "Découvrez avec légèreté les rôles de Joseon, les palais, les vêtements inspirés du hanbok et les motifs traditionnels coréens." },
];
for (const page of culturePages) {
  const canonical = `https://mytesttype.com/${page.locale}/${page.slug}/`;
  const localizedHome = page.locale === "en" ? "/en/guide/past-life/" : `/${page.locale}/guide/past-life/`;
  const html = buildPage({
    title: page.title,
    description: page.description,
    canonical,
    htmlLang: page.locale === "pt-br" ? "pt-BR" : page.locale,
    staticOnly: true,
    ogImage: "https://mytesttype.com/past-life.png",
    hreflangs: [{ lang: "x-default", href: "https://mytesttype.com/guide/past-life/" }, { lang: "ko", href: "https://mytesttype.com/guide/past-life/" }, { lang: "en", href: "https://mytesttype.com/en/korean-past-life/" }, { lang: "ja", href: "https://mytesttype.com/ja/korean-past-life/" }, { lang: "es", href: "https://mytesttype.com/es/vida-pasada-coreana/" }, { lang: "pt-BR", href: "https://mytesttype.com/pt-br/vida-passada-coreana/" }, { lang: "fr", href: "https://mytesttype.com/fr/vie-anterieure-coreenne/" }],
    jsonLd: [{ "@context": "https://schema.org", "@type": "Article", headline: page.title, description: page.description, url: canonical, inLanguage: page.locale, author: { "@type": "Organization", name: "MyTestType" } }],
    bodyHtml: `<img src="/past-life.png" alt="${page.title}" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-bottom:20px"><h1>${page.title}</h1><p style="font-size:1.15em;font-weight:700;color:#6b2d1a">${page.hook}</p><p>${page.body}</p><h2>Discover the Korean culture behind the result</h2><p>${page.culture}</p><p style="margin-top:1.5em"><a href="/">${page.cta}</a></p><p><a href="${localizedHome}">Read the ${page.locale === "ja" ? "Korean culture guide" : "past-life guide"}</a></p>`,
  });
  const dir = join(distDir, page.locale, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
}

/* ── /palm-reading ──────────────────────────── */
{
  const dir = join(distDir, "palm-reading");
  mkdirSync(dir, { recursive: true });
  const html = buildPage({
    title: "AI 손금 분석 | MyTestType",
    description:
      "손바닥 사진에서 보이는 선과 형태를 바탕으로 손금 전통을 문화·오락 관점에서 살펴보는 AI 손금 서비스입니다.",
    canonical: "https://mytesttype.com/palm-reading/",
    ogImage: "https://mytesttype.com/palm-calligraphy.png",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "MyTestType AI 손금 분석",
      url: "https://mytesttype.com/palm-reading/",
      applicationCategory: "EntertainmentApplication",
      operatingSystem: "Any",
      description: "손바닥 사진의 선과 형태를 전통 수상학 상징으로 살펴보는 문화·오락 목적의 AI 손금 서비스",
      inLanguage: ["ko", "en", "ja", "es", "pt", "fr"],
    },
    bodyHtml: `
<h1 style="font-size:1.7em;font-weight:900;margin:0 0 0.5em;color:#111">AI 손금 분석</h1>
<p style="color:#555;margin-bottom:1.2em;line-height:1.7">손을 펼친 정면 사진을 바탕으로 생명선·두뇌선·감정선과 손바닥 형태를 전통 수상학의 상징으로 살펴보는 문화·오락 목적의 서비스입니다.</p>
<p style="color:#555;line-height:1.7">결과는 건강·수명·재산·미래를 확정하는 판단이 아니며, 자기성찰을 위한 참고 안내로만 제공됩니다.</p>`,
  });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
  console.log("✓  palm-reading/index.html");
}

/* ── /gwansang ─────────────────────────────── */
{
  const dir = join(distDir, "gwansang");
  mkdirSync(dir, { recursive: true });
  const html = buildPage({
    title: "AI 관상 분석 | MyTestType",
    description:
      "사진 한 장을 바탕으로 얼굴 특징과 인상에서 보이는 성향을 전통 관상 문화의 언어로 살펴보는 AI 관상 서비스입니다.",
    canonical: "https://mytesttype.com/gwansang/",
    ogImage: "https://mytesttype.com/gwansang.png",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "MyTestType AI 관상 분석",
      url: "https://mytesttype.com/gwansang/",
      applicationCategory: "EntertainmentApplication",
      operatingSystem: "Any",
      description: "사진 속 표정과 인상을 전통 관상 문화의 언어로 살펴보는 문화·오락 목적의 AI 관상 서비스",
      inLanguage: ["ko", "en", "ja", "es", "pt", "fr"],
    },
    bodyHtml: `
<h1 style="font-size:1.7em;font-weight:900;margin:0 0 0.5em;color:#111">AI 관상 분석</h1>
<p style="color:#555;margin-bottom:1.2em;line-height:1.7">사진 속 표정과 인상을 전통 관상 문화의 언어로 살펴보고, 나를 바라보는 새로운 단서를 건네는 문화·오락 목적의 서비스입니다.</p>`,
  });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
  console.log("✓  gwansang/index.html");
}

/* ── /contact ───────────────────────────────── */
{
  const dir = join(distDir, "contact");
  mkdirSync(dir, { recursive: true });
  const html = buildPage({
    title: "문의하기 | MyTestType",
    description: "MyTestType 서비스 이용에 관한 문의와 제안을 이메일로 보내주세요.",
    canonical: "https://mytesttype.com/contact/",
    ogImage: "https://mytesttype.com/opengraph.jpg",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: "MyTestType 문의하기",
      url: "https://mytesttype.com/contact/",
      description: "MyTestType 서비스 이용에 관한 문의와 제안을 이메일로 보내는 페이지",
      inLanguage: ["ko", "en", "ja", "es", "pt", "fr"],
    },
    bodyHtml: `
<h1 style="font-size:1.7em;font-weight:900;margin:0 0 0.5em;color:#111">문의하기</h1>
<p style="color:#555;margin-bottom:1.2em;line-height:1.7">MyTestType 서비스 이용에 관한 문의와 제안을 이메일로 보내주세요.</p>
<p style="color:#555;line-height:1.7"><a href="mailto:proofcom26@gmail.com">proofcom26@gmail.com</a></p>`,
  });
  writeFileSync(join(dir, "index.html"), html, "utf-8");
  console.log("✓  contact/index.html");
}

console.log("\n✅ Pre-render 완료! 운영 서비스 및 공통 페이지 생성");

// GitHub Pages has no server-side redirect layer. Its 404 document handles
// old, indexed MBTI/tarot/pet/blog URLs before the SPA has a chance to load.
writeFileSync(
  join(distDir, "404.html"),
  `<!doctype html><meta charset="utf-8"><script>(function(){var legacy=/^\\/(tests|results|tarot|pet-test|blog)(?:\\/|$)/;location.replace(legacy.test(location.pathname)?"/":"/");}())</script>`,
  "utf8",
);
console.log("✓  legacy URL fallback redirect");

for (const legacyPath of ["tests", "tarot", "pet-test", "blog"]) {
  const directory = join(distDir, legacyPath);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "index.html"), `<!doctype html><meta http-equiv="refresh" content="0; url=/"><script>location.replace("/")</script>`, "utf8");
}
console.log("✓  legacy root redirect pages");
