/* Envoi des commandes à Yalidine : fichier d'importation au format officiel « model_v6.xlsx »
   (yalidine.app › Colis › Importer des colis). L'API Yalidine refuse les appels depuis un navigateur,
   d'où le fichier : mêmes 22 colonnes, dans le même ordre, avec les noms officiels des wilayas et communes. */
import Y from './yalidine.json';

export const YALIDINE_IMPORT_URL = 'https://yalidine.app/app/colis/importer.php';
const DEPART = 'Alger'; // wilaya du compte Yalidine (Rzm Shopping, 16)

/* En-têtes du modèle officiel, recopiés caractère pour caractère (colonnes A à V) */
export const HEADERS = [
  'Wilaya de départ',
  'nom',
  'prénom',
  'téléphone\n(si plusieurs numéro,\nséparez les par une virgule)',
  'adresse',
  'commune (nom)',
  'wilaya (nom)',
  'STOP DESK\n(si oui mettez\nl\'ID du stopdesk)',
  'numero_commande',
  'produit',
  'prix',
  'Assurer le colis ?\n(oui ou non)\nvoir condition dans le site',
  'valeur déclarée\n(la valeur du contenu du colis)',
  'longueur (en CM)\nfacultatif sauf\nsi surpoids\n(total de l’envoi multi-pièce)',
  'largeur (en CM)\nfacultatif sauf\nsi surpoids\n(total de l’envoi multi-pièce)',
  'hauteur (en CM)\nfacultatif sauf\nsi surpoids\n(total de l’envoi multi-pièce)',
  'poids (en KG)\nfacultatif sauf\nsi surpoids\n(total de l’envoi multi-pièce)',
  'livraison gratuite\n(si oui mettez OUI\nsinon laissez vide)',
  'FAIRE UN ECHANGE?\n(si oui mettez OUI\nsinon laissez vide)',
  'OBJET A RECUPERER',
  'NOMBRE DE COLIS\n(de 1 à 100 ; vide = 1)',
  'OUVERTURE AUTORISÉE ?\n(OUI ou NON obligatoire)',
];

/** Wilaya et commune officielles Yalidine pour une commande du site (null si inconnue). */
export function placeOf(shipping) {
  const code = String(Number(shipping?.wilayaCode) || '');
  const hit = Y.c[code]?.[shipping?.commune];
  if (!hit) return null;
  return { wilaya: Y.w[hit[0] - 1], wilayaId: hit[0], commune: hit[1] };
}

/** Bureaux (stop-desks) Yalidine d'une wilaya officielle, ceux de la commune en premier. */
export function desksFor(place) {
  if (!place) return [];
  const list = Y.d.filter(([id]) => Math.floor(id / 10000) === place.wilayaId).map(([id, commune, name]) => ({ id, commune, name }));
  return list.sort((a, b) => Number(b.commune === place.commune) - Number(a.commune === place.commune) || a.commune.localeCompare(b.commune, 'fr'));
}

const clean = (s) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();

/** Nom et prénom à partir du nom complet saisi par la cliente. */
export function splitName(full) {
  const parts = clean(full).split(' ').filter(Boolean);
  if (parts.length < 2) return { nom: parts[0] || '', prenom: parts[0] || '' };
  return { prenom: parts[0], nom: parts.slice(1).join(' ') };
}

const productText = (items) => clean((items || []).map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${[i.brand, i.name, i.option || i.volume].filter(Boolean).join(' ')}`).join(' + ')).slice(0, 250);

/** Problèmes qui empêcheraient l'import chez Yalidine (liste vide = prêt). */
export function problemsOf(order, deskId) {
  const out = [];
  const s = order.shipping || {};
  const phone = String(order.customer?.phone || '').replace(/\D/g, '');
  if (!/^0[5-7]\d{8}$/.test(phone) && !/^0[2-4]\d{7,8}$/.test(phone)) out.push('Numéro de téléphone invalide');
  if (clean(order.customer?.fullName).length < 2) out.push('Nom de la cliente manquant');
  const place = placeOf(s);
  if (!place) out.push(`Commune « ${s.commune || '?'} » introuvable chez Yalidine`);
  if (s.mode === 'bureau' && !deskId) out.push('Choisissez le bureau Yalidine');
  if (s.mode !== 'bureau' && clean(s.address).length < 3) out.push('Adresse de livraison manquante');
  if (!(Number(order.total) > 0)) out.push('Montant à encaisser nul');
  return out;
}

/** Une ligne du fichier, dans l'ordre des colonnes A à V. */
export function rowOf(order, { deskId = null, open = 'NON' } = {}) {
  const s = order.shipping || {};
  const place = placeOf(s);
  const { nom, prenom } = splitName(order.customer?.fullName);
  const total = Math.round(Number(order.total) || 0);
  const fee = Math.round(Number(s.fee) || 0);
  // Livraison offerte sur le site : Yalidine encaisse le total et prend ses frais sur notre solde (« livraison gratuite »,
  // refusée par Yalidine si le solde ne couvre pas les frais). Sinon : Yalidine encaisse le prix des produits
  // + ses propres frais de livraison (= total du site tant que nos tarifs sont les siens).
  const free = fee <= 0;
  const price = free ? total : Math.max(0, total - fee);
  const bureau = s.mode === 'bureau';
  return [
    DEPART,
    nom,
    prenom,
    String(order.customer?.phone || '').replace(/\D/g, ''),
    bureau ? clean(s.address) || place?.commune || '' : clean(s.address),
    place?.commune || '',
    place?.wilaya || '',
    bureau && deskId ? Number(deskId) : '',
    String(order.number || order.id),
    productText(order.items),
    price,
    'non',
    price,
    '', '', '', '',
    free ? 'OUI' : '',
    '',
    '',
    1,
    open === 'OUI' ? 'OUI' : 'NON',
  ];
}

/* ---------------------------------------------------------------- fichier .xlsx (zip sans compression) */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  // caractères interdits en XML
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = (i) => { let s = ''; i += 1; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

function sheetXml(rows, strings) {
  const index = new Map();
  const sid = (v) => { if (!index.has(v)) { index.set(v, strings.length); strings.push(v); } return index.get(v); };
  const body = rows.map((r, ri) => {
    const cells = r.map((v, ci) => {
      const ref = `${col(ci)}${ri + 1}`;
      const st = ri === 0 ? ' s="1"' : typeof v === 'number' ? '' : ' s="2"';
      if (v === '' || v === null || v === undefined) return '';
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
      return `<c r="${ref}"${st} t="s"><v>${sid(String(v))}</v></c>`;
    }).join('');
    return `<row r="${ri + 1}"${ri === 0 ? ' ht="105" customHeight="1"' : ''}>${cells}</row>`;
  }).join('');
  const widths = [16, 18, 14, 16, 34, 18, 16, 14, 16, 46, 10, 12, 14, 10, 10, 10, 10, 14, 14, 14, 12, 14];
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><cols>${cols}</cols><sheetData>${body}</sheetData></worksheet>`;
}

const FILES = (sheet, strings) => ({
  '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>',
  '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Feuil1" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>',
  'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml': sheet,
  'xl/sharedStrings.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">${strings.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`,
});

let CRC;
const crc32 = (bytes) => {
  if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
  let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
};
function zip(files) {
  const enc = new TextEncoder();
  const parts = []; const central = []; let offset = 0;
  const u16 = (v) => [v & 0xff, (v >>> 8) & 0xff];
  const u32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
  for (const [name, text] of Object.entries(files)) {
    const data = enc.encode(text); const fname = enc.encode(name); const crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(fname.length), ...u16(0)];
    parts.push(new Uint8Array(head), fname, data);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(fname.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), fname);
    offset += head.length + fname.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(Object.keys(files).length), ...u16(Object.keys(files).length), ...u32(size), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** Fichier Yalidine prêt à importer pour une liste de lignes (rowOf). */
export function buildFile(rows) {
  const strings = [];
  const sheet = sheetXml([HEADERS, ...rows], strings);
  return zip(FILES(sheet, strings));
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------------------------------------------------------------- envoi automatique (API Yalidine via le relais) */
/* Relais Google Apps Script « Relais Yalidine - Rzm Beauty » : il garde les clés API Yalidine
   et n'accepte que les membres actifs de l'équipe connectés au panel. */
export const RELAY_URL = 'https://script.google.com/macros/s/AKfycbwdR3QbGmwjkr4I0iAqXFDMLyxOI-E2Rwt1DEL2AUiuloYQwdUphSo2_0HInrFxnElR/exec';
export const YALIDINE_LABEL = (tracking) => `https://yalidine.app/app/bordereau.php?tracking=${encodeURIComponent(tracking)}`;

/** Colis au format de l'API Yalidine (POST /v1/parcels), mêmes règles que le fichier. */
export function parcelOf(order, { deskId = null, open = 'NON' } = {}) {
  const r = rowOf(order, { deskId, open });
  const bureau = order.shipping?.mode === 'bureau';
  return {
    order_id: r[8],
    from_wilaya_name: r[0],
    firstname: r[2],
    familyname: r[1],
    contact_phone: r[3],
    address: r[4] || r[5],
    to_commune_name: r[5],
    to_wilaya_name: r[6],
    product_list: r[9] || 'Cosmétiques',
    price: r[10],
    do_insurance: false,
    declared_value: r[12],
    length: 20, width: 15, height: 10, weight: 1,
    freeshipping: r[17] === 'OUI',
    is_stopdesk: bureau,
    ...(bureau && deskId ? { stopdesk_id: Number(deskId) } : {}),
    has_exchange: false,
    opening_decision: open === 'OUI' ? 'accept' : 'reject',
  };
}

export async function relay(payload) {
  if (!RELAY_URL) throw new Error('relais-absent');
  const { adminAuth } = await import('./fb.js');
  const idToken = await adminAuth.currentUser?.getIdToken();
  if (!idToken) throw new Error('non-connecte');
  // text/plain : requête simple, acceptée par Google Apps Script sans vérification préalable du navigateur
  const res = await fetch(RELAY_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...payload, idToken }) });
  return res.json();
}

const ERRORS = {
  'non-autorise': 'Accès refusé : reconnectez-vous au panel.',
  'cles-manquantes': 'Clés API Yalidine absentes du relais.',
  'relais-absent': 'Relais Yalidine pas encore branché.',
  'non-connecte': 'Session expirée : reconnectez-vous.',
};
export const relayError = (code, message) => ERRORS[code] || message || 'Yalidine ne répond pas. Réessayez.';

/**
 * Crée les colis chez Yalidine. Renvoie, pour chaque commande, { ok, tracking, label } ou { ok: false, message }.
 */
export async function sendParcels(items) {
  const parcels = items.map(({ order, deskId, open }) => parcelOf(order, { deskId, open }));
  const r = await relay({ action: 'create', parcels });
  if (!r?.ok && !r?.result) return Object.fromEntries(items.map(({ order }) => [order.id, { ok: false, message: relayError(r?.error, r?.message) }]));
  const result = r.result || {};
  return Object.fromEntries(items.map(({ order }, i) => {
    const x = result[parcels[i].order_id];
    if (x?.success && x.tracking) return [order.id, { ok: true, tracking: x.tracking, label: x.label || YALIDINE_LABEL(x.tracking) }];
    const msg = x?.message || result?.error?.message || (typeof result === 'string' ? result : '') || `Refus de Yalidine (code ${r.status || '?'})`;
    return [order.id, { ok: false, message: msg }];
  }));
}

/** Supprime un colis encore « en préparation » chez Yalidine. */
export async function deleteParcel(tracking) {
  const r = await relay({ action: 'delete', tracking });
  const row = Array.isArray(r?.result) ? r.result[0] : r?.result;
  return { ok: Boolean(r?.ok && (row?.deleted ?? true)), message: relayError(r?.error, r?.message) };
}
