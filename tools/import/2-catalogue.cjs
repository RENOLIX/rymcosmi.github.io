// Construit le catalogue du site à partir du flux produits (copie locale dans dir)
const fs = require('fs'), path = require('path');
const [dir, site] = process.argv.slice(2);
let all = []; for (const f of fs.readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f))) all = all.concat(JSON.parse(fs.readFileSync(path.join(dir, f))).products);
const M = JSON.parse(fs.readFileSync(path.join(dir, 'membership.json')));
const inC = (h, ...cs) => cs.some((c) => (M[c] || []).includes(h));
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const U = (s) => strip(s).toUpperCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

const BRANDS = [ // [préfixes du titre (sans accents), nom affiché]
  [['MADAGASCAR CENTELLA', 'SKIN 1004', 'SKIN1004'], 'SKIN1004'], [['LA ROCHE POSAY', 'LA ROCHE-POSAY'], 'La Roche-Posay'], [['AROMA ZONE', 'AROMA-ZONE'], 'Aroma-Zone'],
  [['AVENE'], 'Avène'], [["L'OREAL", 'LOREAL', 'L OREAL'], "L'Oréal"], [['BEAUTY OF JOSEON'], 'Beauty of Joseon'], [['PURITO SEOUL', 'PURITO'], 'Purito Seoul'],
  [['THE ORDINARY'], 'The Ordinary'], [['K-SECRET', 'K SECRET'], 'K-Secret'], [['BALANCE ACTIVE FORMULA'], 'Balance Active Formula'], [["I'M FROM", 'IM FROM'], "I'm From"],
  [["DR TEAL'S", 'DR TEALS'], "Dr Teal's"], [['SOME BY MI'], 'Some By Mi'], [['SECRET KEY'], 'Secret Key'], [['SOLEIL DES ILES'], 'Soleil des Îles'], [['HARUHARU WONDER', 'HARUHARU'], 'Haruharu Wonder'],
  [['DR.ALTHEA', 'DR ALTHEA'], 'Dr.Althea'], [['DR.MELAXIN', 'DR MELAXIN', 'DR. MELAXIN'], 'Dr.Melaxin'], [['DR.G', 'DR G '], 'Dr.G'], [['LUXEOL'], 'Luxéol'], [['CAVAILLES'], 'Cavaillès'],
  [['ADVANCED CLINICALS'], 'Advanced Clinicals'], [['MARY & MAY', 'MARY&MAY', 'MARY AND MAY'], 'Mary & May'], [['ROUND LAB', 'ROUNDLAB'], 'Round Lab'], [['CERAVE'], 'CeraVe'], [['COSRX'], 'COSRX'],
  [['AXIS-Y', 'AXIS Y'], 'AXIS-Y'], [['SVR'], 'SVR'], [['TIRTIR'], 'TIRTIR'], [['VT ', 'VT -'], 'VT'], [['CENTELLIAN24', 'CENTELLIAN 24'], 'Centellian24'], [['MEDICUBE'], 'Medicube'], [['NUMBUZIN'], 'numbuzin'],
  [['ANUA'], 'Anua'], [['BIODERMA'], 'Bioderma'], [['EUCERIN'], 'Eucerin'], [['VICHY'], 'Vichy'], [['GARNIER'], 'Garnier'], [['MIXA'], 'Mixa'], [['CAUDALIE'], 'Caudalie'], [['NUXE'], 'Nuxe'], [['URIAGE'], 'Uriage'],
  [['SHEGLAM'], 'SHEGLAM'], [['MOEV', 'MOVE ANNURCATIN'], 'Moev'], [['DEEP WATER'], 'Deep Water'], [['GOODAL'], 'Goodal'], [['BYPHASSE'], 'Byphasse'], [['ARENCIA'], 'Arencia'], [['ABIB'], 'Abib'],
  [['CELIMAX'], 'Celimax'], [['EQQUALBERRY'], 'Eqqualberry'], [['TOCOBO'], 'Tocobo'], [['EPII'], 'Epii'], [['BIODANCE'], 'Biodance'], [['MARVIS'], 'Marvis'], [['TORRIDEN'], 'Torriden'], [['JUMISO'], 'Jumiso'],
  [['SEAPURI'], 'Seapuri'], [['EMBRYOLISSE'], 'Embryolisse'], [['ETIAXIL'], 'Etiaxil'], [['CICABIAFINE'], 'Cicabiafine'], [['DIADERMINE'], 'Diadermine'], [['MIXSOON'], 'Mixsoon'], [['LATTAFA'], 'Lattafa'],
  [['BIOXCIN'], 'Bioxcin'], [['CREST'], 'Crest'], [['FEMFRESH'], 'Femfresh'], [['IUNIK'], 'iUNIK'], [['ZARA'], 'Zara'], [['YARI'], 'Yari'], [['VASELINE'], 'Vaseline'], [['SCHOLL'], 'Scholl'], [['MUSTELA'], 'Mustela'],
  [['NOREVA'], 'Noreva'], [['DUCRAY'], 'Ducray'], [['DUCARY'], 'Ducray'], [['PURCELL'], 'Purcell'], [['UNLEASHIA'], 'Unleashia'], [['ACURE'], 'Acure'], [['MIELLE'], 'Mielle'], [['ARM & HAMMER', 'ARM&HAMMER'], 'Arm & Hammer'],
  [['CETAPHIL'], 'Cetaphil'], [['NIVEA'], 'Nivea'], [['AXIS - Y'], 'AXIS-Y'], [['EQQUAL BERRY'], 'Eqqualberry'], [['SEOUL 1988'], 'K-Secret'], [['DR. ALTHEA'], 'Dr.Althea'], [['MADAGASCAR'], 'SKIN1004'], [['TSUBAKI'], 'Tsubaki'], [['STRIDEX'], 'Stridex'], [['BIO-OIL'], 'Bio-Oil'], [['PANOXYL'], 'PanOxyl'], [['OLD SPICE'], 'Old Spice'], [['TONYMOLY'], 'Tonymoly'], [['COSHEAL'], 'Cosheal'], [['RUEBROCA'], 'Ruebroca'], [['PIEL SANA'], 'Piel Sana'], [['BYPHASS'], 'Byphasse'], [['BEPANTHEN'], 'Bepanthen'], [['BIAFINE'], 'Biafine'], [['A-DERMA'], 'A-Derma'],
  [['ISISPHARMA'], 'Isispharma'], [['SEPHORA'], 'Sephora'], [['BIOAQUA'], 'Bioaqua'], [['GILLETTE'], 'Gillette'], [["O'KEEFFE'S"], "O'Keeffe's"], [["DR.SCHOLL'S", "DR SCHOLL'S"], 'Scholl'],
  [['MAKEUP FOREVER', 'MAKE UP FOR EVER', 'MAKE UP FOREVER'], 'Make Up For Ever'], [['&HONEY'], '&honey'], [["A'PLEU"], "A'Pleu"], [['NANA'], 'Nana'], [['INSTITUTO ESPANOL'], 'Instituto Español'],
  [['DAYLONG'], 'Daylong'], [['SKINCEUTICALS'], 'SkinCeuticals'], [['FILORGA'], 'Filorga'], [['SESDERMA'], 'Sesderma'], [['NEUTROGENA'], 'Neutrogena'], [['PANTENE'], 'Pantene'],
  [['KERASTASE'], 'Kérastase'], [['OLAPLEX'], 'Olaplex'], [['MAYBELLINE'], 'Maybelline'], [['ESSENCE'], 'essence'], [['NYX'], 'NYX'], [['REVOLUTION'], 'Revolution'], [['DOVE'], 'Dove'],
  [['PALMER', "PALMER'S"], "Palmer's"], [['SKIN AQUA'], 'Skin Aqua'], [['BIORE'], 'Bioré'], [['HADA LABO'], 'Hada Labo'], [['KLAIRS', 'DEAR KLAIRS'], 'Klairs'], [['BENTON'], 'Benton'], [['DERCOS'], 'Vichy'], [['DEXERYL'], 'Dexeryl'], [['KLORANE'], 'Klorane'], [['BEAUTY OF'], 'Beauty of Joseon']
];
const GENERIC = new Set(['HUILE', 'COFFRET', 'CREME', 'SERUM', 'ENSEMBLE', 'LAIT', 'GEL', 'MASQUE', 'BRUME', 'PACK', 'KIT', 'SET', 'SAVON', 'SHAMPOOING', 'LOT', 'DUO', 'TRIO', 'ROBE', 'HIJAB', 'BURKINI', 'BOUCLES', 'COLLIER', 'BRACELET', 'PYJAMAS', 'LINGERIE', 'SANDALE', 'TAKM', 'CARDIGAN', 'BABI', 'DRESS', 'PARURE', 'CHAINE', 'BROSSE', 'SECHE', 'LISSEUR', 'FER', 'BOUCLEUR', 'APPAREIL', 'DIFFUSEUR', 'PATCH', 'PATCHS', 'MINI', 'NEW', 'THE', 'LA', 'LE', 'LES', 'S', 'CR', 'DR']);
const ACR = /^(PDRN|NAD\+?|NAD\+PDRN|SPF\d*\+*|PA\+*|TXA|PHA|AHA|BHA|LHA|EGF|UV|BB|CC|NMN|PH|HA|PM|AM|II|III|IV|LED|USB|AC|DNA|CICA|ZERO|AZ|GABA|MTS|PLA|SOS|XL|XXL|EDP|EDT|B3|B5|C|E|A|K|UVA|UVB|3D|ATP)$/;
const LOW = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'à', 'a', 'au', 'aux', 'avec', 'pour', 'en', 'sur', 'sans', 'of', 'and', 'with', 'the', 'for', 'to', 'in', 'd', 'l']);
const casing = (s) => s.replace(/\s+/g, ' ').trim().split(' ').map((w, i) => {
  if (/\d/.test(w)) return w.replace(/(\d)(ML|GR|G|MG|PCS|PADS|PATCHES)\b/gi, (m, d, u) => d + ' ' + u.toLowerCase()).replace(/^(\d+)(ML|G|GR)$/i, (m, d, u) => d + ' ' + u.toLowerCase());
  const bare = w.replace(/[(),:;]/g, '');
  if (ACR.test(strip(bare).toUpperCase())) return w.toUpperCase();
  if (/^(ML|G|GR|MG)$/i.test(bare)) return w.toLowerCase();
  const lw = w.toLowerCase();
  if (i > 0 && LOW.has(lw)) return lw;
  return lw.replace(/(^|[-(./'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}).join(' ');
function brandOf(title) {
  const words = title.trim().split(/\s+/);
  const tW = words.map((w) => U(w).replace(/[(),:;]+$/g, "").replace(/^[(]+/, ""));
  const find = (pp, startOnly) => {
    const n = pp.split(" ").length;
    for (let i = 0; i + n <= tW.length; i++) { if (startOnly && i > 0) break; if (tW.slice(i, i + n).join(" ") === pp) return [i, n]; }
    return null;
  };
  for (const pass of [true, false]) for (const [pre, name] of BRANDS) for (const p of pre) {
    if (!pass && ['ESSENCE', 'NANA', 'DOVE', 'REVOLUTION', 'BENTON', 'ZARA', 'CREST'].includes(p)) continue;
    const pp = p.trim().replace(/ -$/, "");
    const hit = find(pp, pass) || (pp.includes(" ") ? null : null);
    if (!hit) continue;
    const [i, n] = hit; const rest = words.slice(0, i).concat(words.slice(i + n));
    while (rest.length && /^[-–:]$/.test(rest[0])) rest.shift();
    while (rest.length && /^[-–:]$/.test(rest[rest.length - 1])) rest.pop();
    return [name, rest.join(" ").replace(/\s[-–]\s[-–]\s/g, " - ")];
  }
  return ["", title];
}
const volOf = (t) => { const m = [...U(t).matchAll(/(\d+(?:[.,]\d+)?)\s?(ML|G|GR|MG|PADS|PATCHES|PCS|PIECES)\b/g)].pop(); return m ? `${m[1].replace(',', '.')} ${m[2].toLowerCase().replace('gr', 'g').replace('pieces', 'pièces')}` : ''; };

// ---- catégories ----
const COLL = {
  'gel-nettoyant': ['sv-nettoyants'], toner: ['sv-lotion'], essence: ['sv-lotion'], pads: ['sv-lotion'], serum: ['sv-serum'],
  'creme-hydratante': ['sv-creme-jour', 'besoin-hydratant'], 'contour-des-yeux': ['sv-contour-yeux'], exfoliants: ['sv-gommage'], 'mask-sheet': ['sv-masques'],
  'protection-solaire': ['sv-solaire'], 'ecran-total': ['sv-solaire'], acne: ['peau-acneique', 'besoin-pour-acne', 'besoin-anti-imperfections'],
  pores: ['besoin-pores', 'sv-peau-mixte-grasse'], rides: ['besoin-anti-rides', 'sv-peau-mature'], hyperpigmentation: ['besoin-anti-taches'], 'teint-uniforme': ['besoin-anti-taches', 'besoin-glow'],
  trritation: ['sv-peau-sensible', 'besoin-peau-sensible'], sechersse: ['sv-peau-seche', 'besoin-hydratant'], 'cheveux-abimes': ['ch-secs-abimes', 'besoin-reparation'],
  'appareils-de-coiffures': ['ch-appareils'], 'brosse-soufflante': ['ch-appareils'], 'categorie-boucleur': ['ch-appareils'], 'categorie-brosse-lissante': ['ch-appareils'],
  'soins-des-pieds': ['cb-pieds'], femfresh: ['cb-intime'], 'idees-de-cadeaux': ['sv-coffrets']
};
const has = (t, re) => re.test(t);
function typeFromTitle(t) {
  if (has(t, /DEODORAN/)) return ['cb-deodorant'];
  if (has(t, /DENTIFRICE|TOOTHPASTE|BAIN DE BOUCHE|MOUTHWASH|WHITESTRIP|BLANCHIMENT/)) return ['cb-dentaire'];
  if (has(t, /INTIME|INTIMATE/)) return ['cb-intime'];
  if (has(t, /\bPIED|FOOT|FEET|TALON/)) return ['cb-pieds'];
  if (has(t, /HAND CREAM|CREME MAINS|\bMAINS\b|\bNAIL|ONGLE|CUTICULE/)) return ['cb-mains'];
  if (has(t, /SHAMPO|CONDITIONER|APRES[- ]SHAMPO|HAIR|CHEVEU|CAPILLAIRE|SCALP|CUIR CHEVELU|ANTI[- ]CHUTE|DERCOS|LUXEOL|BIOXCIN/)) {
    const c = ['cheveux'];
    if (has(t, /PRE[- ]?SHAMPO/)) c.push('ch-preshampoing'); else if (has(t, /SHAMPO/)) c.push('ch-shampoing');
    if (has(t, /CONDITIONER|APRES[- ]SHAMPO/)) c.push('ch-apres-shampoing');
    if (has(t, /MASK|MASQUE|TREATMENT/)) c.push('ch-masque');
    if (has(t, /OIL|HUILE|SERUM|ESSENCE/)) c.push('ch-serum-huile');
    if (has(t, /GELULE|CAPSULE|COMPLEMENT|VITAMIN|TABLET|COMPRIME/) && !has(t, /SERUM|SHAMPO/)) c.push('ch-complements');
    if (has(t, /CHUTE|LOSS|TONIC|GROWTH|POUSSE/)) c.push('besoin-anti-chute');
    if (has(t, /HEAT|THERMO/)) c.push('ch-protection-thermique');
    if (has(t, /MIST|PARFUM|PERFUME/)) c.push('ch-parfum');
    if (c.length === 1) c.push('ch-soin-specifique');
    return c;
  }
  if (has(t, /BODY|CORPS|SHOWER|DOUCHE|BATH|BAIN|SAVON|SOAP/)) {
    if (has(t, /SCRUB|GOMMAGE|EXFOLI/)) return ['cb-gommage'];
    if (has(t, /SHOWER|DOUCHE|WASH|SAVON|SOAP|BAIN MOUSSANT/)) return ['cb-gel-douche'];
    if (has(t, /SPF|SOLAIRE|SUN/)) return ['cb-solaire'];
    if (has(t, /MIST|BRUME|SPLASH/)) return ['cb-brume-corps'];
    return ['cb-creme-corps'];
  }
  if (has(t, /EAU DE PARFUM|EAU DE TOILETTE|\bEDP\b|\bEDT\b|PARFUM|PERFUME/)) return has(t, /HOMME|\bMEN\b|POUR LUI/) ? ['pf-homme-edp'] : ['pf-femme-edp'];
  if (has(t, /LIP BALM|BAUME LEVRE|LIP MASK|LIP SLEEPING|LIP OIL|LIP TREATMENT|LEVRES?\b/) && !has(t, /SHEGLAM|GLOSS|ROUGE/)) return ['sv-soin-levres'];
  const c = [];
  if (has(t, /EYE|YEUX|CONTOUR/)) c.push('sv-contour-yeux');
  if (has(t, /CLEANS|NETTOYANT|FOAM|MOUSSE NETTOY|MICELLA|DEMAQUILL|CLEANSING|WASH|RICE CAKE/)) c.push('sv-nettoyants');
  if (has(t, /TONER|TONIQUE|LOTION|ESSENCE|MIST|BRUME|\bPADS?\b/)) c.push('sv-lotion');
  if (has(t, /SERUM|AMPOULE|AMPOULE|BOOSTER|CONCENTRATE|\bDROPS?\b/)) c.push('sv-serum');
  if (has(t, /SPF|SUN|SOLAIRE|ANTHELIOS|ECRAN/)) c.push('sv-solaire');
  if (has(t, /MASK|MASQUE/) && !has(t, /EYE/)) c.push('sv-masques');
  if (has(t, /PEEL|SCRUB|GOMMAGE|EXFOLI|AHA|BHA/)) c.push('sv-gommage');
  if (has(t, /NIGHT|NUIT|SLEEPING|OVERNIGHT/)) c.push('sv-creme-nuit');
  if (has(t, /CREAM|CREME|MOISTURI|GEL[- ]CREAM|BALM|BAUME|EMULSION|FLUIDE|LOTION HYDRAT/) && !c.includes('sv-solaire')) c.push('sv-creme-jour');
  if (has(t, /COFFRET|KIT|\bSET\b|TRIO|DUO|ROUTINE/)) c.push('sv-coffrets');
  if (has(t, /CAPSULE|GELULE|COLLAGEN DRINK|COMPLEMENT/) && !has(t, /SERUM|MIST|CREAM/)) c.push('sv-complements');
  if (has(t, /GUA SHA|ROLLER|RULER|PINCE|EPONGE|SPONGE/)) c.push('sv-accessoires');
  if (has(t, /ACNE|BLEMISH|IMPERFECTION|SPOT|EFFACLAR|NORMADERM|SEBIUM|SALICYL|SULFUR|AZELA/)) c.push('besoin-anti-imperfections');
  if (has(t, /RETIN|COLLAGEN|PEPTIDE|LIFT|FIRMING|WRINKLE|RIDES|ANTI[- ]?AGE|NAD|BAKUCHIOL/)) c.push('besoin-anti-rides');
  if (has(t, /VITAMIN C|VITA C|BRIGHTEN|ECLAT|GLOW|GLUTATHI|NIACINAMID|TXA|TRANEXAM|KOJIC|DARK SPOT|PIGMENT|TACHE|ARBUTIN/)) c.push('besoin-anti-taches', 'besoin-glow');
  if (has(t, /HYALURON|HYDRA|MOIST|AQUA|WATER|CERAMID/)) c.push('besoin-hydratant');
  if (has(t, /PORE/)) c.push('besoin-pores');
  if (has(t, /CICA|CENTELLA|SOOTH|APAIS|SENSIBL|SENSITIVE|PANTHENOL|HEARTLEAF|RELIEF|CALM/)) c.push('besoin-peau-sensible', 'sv-peau-sensible');
  return c.length ? c : ['soins-visage'];
}
function makeupType(t) {
  const m = [];
  if (has(t, /FOUNDATION|FOND DE TEINT|BB CREAM|CC CREAM|SKIN TINT|TEINT/)) m.push('mk-fond-de-teint');
  if (has(t, /CONCEAL|ANTI[- ]CERNE|CORRECT/)) m.push('mk-anti-cernes');
  if (has(t, /PRIMER|BASE|SETTING SPRAY|FIXAT|FIXING/)) m.push('mk-base-teint');
  if (has(t, /POWDER|POUDRE/)) m.push('mk-poudre');
  if (has(t, /BLUSH/)) m.push('mk-blush');
  if (has(t, /BRONZ|CONTOUR/)) m.push('mk-bronzer');
  if (has(t, /HIGHLIGHT|ILLUMIN|ENLUMIN/)) m.push('mk-highlighter');
  if (has(t, /PALETTE/) && has(t, /EYE|YEUX|FARD|SHADOW/)) m.push('mk-palette-yeux'); else if (has(t, /PALETTE/)) m.push('mk-palette-teint');
  if (has(t, /SHADOW|FARD|PAUPIERE/) && !m.includes('mk-palette-yeux')) m.push('mk-palette-yeux');
  if (has(t, /MASCARA/) && !has(t, /BROW|SOURCIL/)) m.push('mk-mascara');
  if (has(t, /LINER/) && !has(t, /LIP/)) m.push('mk-eyeliner');
  if (has(t, /KHOL|KOHL|KAJAL|EYE PENCIL|CRAYON YEUX/)) m.push('mk-khol');
  if (has(t, /BROW|SOURCIL/)) m.push(has(t, /GEL|MASCARA/) ? 'mk-gel-sourcils' : has(t, /KIT/) ? 'mk-kit-sourcils' : 'mk-crayon-sourcils');
  if (has(t, /LIPSTICK|ROUGE A LEVRE|LIP COLOR|MATTE LIP/)) m.push('mk-rouge-levres');
  if (has(t, /GLOSS|LIP OIL|HUILE A LEVRE|BRILLANT A LEVRE/)) m.push('mk-gloss');
  if (has(t, /LIP ?LINER|CRAYON A LEVRE|LIP PENCIL/)) m.push('mk-crayon-levres');
  if (has(t, /LIP BALM|BAUME/)) m.push('mk-baume-levres');
  if (has(t, /PLUMP|REPULP/)) m.push('mk-base-levres');
  if (has(t, /MAKEUP REMOVER|DEMAQUILL|MICELLA/)) m.push('mk-demaquillants');
  if (has(t, /BRUSH|PINCEAU|EPONGE|SPONGE|BLENDER/)) m.push('mk-pinceaux');
  if (has(t, /TROUSSE|POCHETTE|POUCH|BAG/)) m.push('beauty-bags');
  if (has(t, /COFFRET|\bSET\b|KIT/) && !m.length) m.push('mk-coffrets');
  return m.length ? m : ['makeup'];
}
function fashionType(t) {
  if (has(t, /SALAT|PRIERE/)) return ['mode-priere'];
  if (has(t, /HIJAB/) && !has(t, /ROBE/)) return ['mode-hijab'];
  if (has(t, /BURKINI/)) return ['mode-burkini'];
  if (has(t, /BOUCLES|COLLIER|BRACELET|GOURMETTE|PARURE|CHAINE|BAGUE|MONTRE/)) return ['mode-bijoux'];
  if (has(t, /SANDAL|CHAUSSURE|ESCARPIN|SABO|BASKET|MOCASSIN/)) return ['mode-chaussures'];
  if (has(t, /PYJAMA|LINGERIE/)) return ['mode-pyjamas'];
  if (has(t, /\bSAC\b/)) return ['mode-sacs'];
  return ['mode-vetements'];
}
const KNOCKOFF = /\bLV\b|BRACELET H\b|\bT C\b|LOVE AVEC TOURNEVIS|PRIMARK|SHEIN|ZARA\b(?!.*(PARFUM|EAU|EDP|EDT|ML))/;
const FASHION_C = ['robes', 'robes-longues', 'ensembles', 'hijab', 'sac', 'chaussure', 'bijoux', 'burkini', 'pyjamas-et-sous-vetements', 'takm-salat', 'foulard', 'montre'];
const MINE = [/ANUA AZELAIC ACID 10.*HYALURON/, /345 RELIEF CREAM\b(?!.*(MIST|TONER|SERUM))/, /NO\.?\s?9 NAD\+? BIO LIFTING/];

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&#x27;/g, '’').replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/&ccedil;/g, 'ç').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
const paras = (html) => decode((html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h\d|div|tr)>/gi, '\n').replace(/<li[^>]*>/gi, '• ').replace(/<[^>]+>/g, ''))
  .split('\n').map((x) => x.replace(/\*\*/g, '').replace(/[ \t]+/g, ' ').trim()).filter((x) => x && !/^[•\-–]\s*$/.test(x)).slice(0, 60);

const out = [], imgs = [], seen = new Set(), stats = { skipped: 0, elec: 0, knock: 0, mine: 0, nostock: 0 };
const catDir = path.join(site, 'public', 'catalog'); fs.rmSync(catDir, { recursive: true, force: true }); fs.mkdirSync(catDir, { recursive: true });
for (const p of all) {
  const avail = p.variants.filter((v) => v.available);
  if (!avail.length) { stats.nostock++; continue; }
  const T = U(p.title), h = p.handle;
  if (inC(h, 'electronics', 'electroniques', 'maison') && !inC(h, 'categorie-beaute', 'beaute-2')) { stats.elec++; continue; }
  if (MINE.some((r) => r.test(T))) { stats.mine++; continue; }
  if (/HUAWEI|BLUETOOTH|BLUTOOTH|SPEAKER|MONTRE CONNECT|ECOUTEUR|CHARGEUR|POWER ?BANK|ASPIRATEUR|DEFROISSEUR|CLE USB|DISQUE DUR/.test(T)) { stats.elec++; continue; }
  const fashion = inC(h, ...FASHION_C) || !!p.product_type;
  if (fashion) { stats.knock++; continue; } // mode, lunettes et maison retirés de la boutique
  if (!p.images.length) { stats.skipped++; continue; }
  let cats;
  if (fashion) cats = fashionType(T);
  else {
    cats = new Set();
    for (const [c, v] of Object.entries(COLL)) if (inC(h, c)) v.forEach((x) => cats.add(x));
    const mk = inC(h, 'makeup', 'categorie-sheglam') || /SHEGLAM/.test(T);
    const pf = inC(h, 'parfum') || /EAU DE PARFUM|EAU DE TOILETTE|LATTAFA/.test(T);
    const hair = inC(h, 'soins-capillaire', 'cheveux-abimes', 'appareils-de-coiffures', 'brosse-soufflante');
    if (mk) makeupType(T).forEach((x) => cats.add(x));
    else if (pf) (/HOMME|\bMEN\b|POUR LUI/.test(T) ? ['pf-homme-edp'] : /BRUME|MIST|SPLASH/.test(T) ? ['pf-femme-brume'] : /HAIR|CHEVEU/.test(T) ? ['pf-femme-cheveux'] : ['pf-femme-edp']).forEach((x) => cats.add(x));
    else {
      const tt = typeFromTitle(T);
      if (hair && !tt[0].startsWith('ch') && tt[0] !== 'cheveux') cats.add('ch-soin-specifique');
      tt.forEach((x) => cats.add(x));
    }
    if (cats.has('cheveux')) { cats.delete('cheveux'); if (![...cats].some((x) => x.startsWith('ch-'))) cats.add('ch-soin-specifique'); }
    cats = [...cats];
  }
  let slug = h.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  while (seen.has(slug)) slug += '-2'; seen.add(slug);
  const [brand, rest] = fashion ? ['', p.title] : brandOf(p.title);
  let name = casing(rest.replace(/\((\s*NEW\s*)\)|\bNEW\b|\(\s*\)/gi, '').replace(/^[\s:–-]+/, ''));
  if (!name) name = casing(p.title);
  const variants = avail.length > 1 || (avail[0].title && avail[0].title !== 'Default Title') ? avail.map((v) => [casing(v.title), Math.round(+v.price)]) : null;
  const price = Math.min(...avail.map((v) => Math.round(+v.price)));
  const n = Math.min(3, p.images.length);
  const key = Number(p.id).toString(36);
  const item = { s: slug, f: key, b: brand, n: name, p: price, vol: volOf(p.title), c: cats, k: n };
  if (variants && variants.length > 1) item.v = variants;
  out.push(item);
  imgs.push({ slug: key, urls: p.images.slice(0, n).map((x) => x.src) });
  fs.writeFileSync(path.join(catDir, key + '.json'), JSON.stringify({ d: paras(p.body_html) }));
}
fs.writeFileSync(path.join(site, 'src', 'catalog.json'), JSON.stringify(out));
fs.writeFileSync(path.join(dir, 'images.json'), JSON.stringify(imgs));
const cc = {}; out.forEach((o) => o.c.forEach((c) => (cc[c] = (cc[c] || 0) + 1)));
console.log('produits', out.length, stats, 'avec variantes', out.filter((o) => o.v).length, 'sans marque', out.filter((o) => !o.b).length, 'images', imgs.reduce((s, i) => s + i.urls.length, 0));
console.log(Object.entries(cc).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join(' '));
console.log(out.slice(0, 25).map((o) => `${o.b} | ${o.n} | ${o.vol} | ${o.p} | ${o.c.join(',')}`).join('\n'));
console.log('SANS MARQUE:', out.filter((o) => !o.b && !o.c[0].startsWith('mode')).map((o) => o.n).slice(0, 40).join(' / '));
