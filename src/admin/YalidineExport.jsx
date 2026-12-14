import { useMemo, useState } from 'react';
import { fmtDA, markYalidine, millis, setOrderStatus } from './data.js';
import { Btn, Empty, fmtDate, Select, Sheet, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { useSession } from './session.jsx';
import { buildFile, desksFor, download, placeOf, problemsOf, rowOf, YALIDINE_IMPORT_URL } from './yalidine.js';

const OPEN_KEY = 'rzm_yal_open';
const readOpen = () => { try { return localStorage.getItem(OPEN_KEY) === 'OUI' ? 'OUI' : 'NON'; } catch { return 'NON'; } };

/**
 * Panneau « Envoyer à Yalidine » : choisit les commandes confirmées, vérifie chaque colis,
 * puis télécharge le fichier d'importation Yalidine et note l'envoi sur chaque commande.
 */
export default function YalidineExport({ orders, onlyId, onClose }) {
  const { me } = useSession();
  const toast = useToast();
  const [showSent, setShowSent] = useState(Boolean(onlyId));
  const pool = useMemo(() => orders
    .filter((o) => (onlyId ? o.id === onlyId : o.status === 'confirmée' && (showSent || !o.yalidine)))
    .sort((a, b) => (millis(a.createdAt) || 0) - (millis(b.createdAt) || 0)), [orders, onlyId, showSent]);

  // bureau choisi par commande (pré-rempli avec le bureau de la commune s'il y en a un)
  const [desks, setDesks] = useState(() => Object.fromEntries(orders.map((o) => {
    if (o.shipping?.mode !== 'bureau') return [o.id, ''];
    if (o.yalidine?.deskId) return [o.id, String(o.yalidine.deskId)];
    const place = placeOf(o.shipping);
    const near = desksFor(place).filter((d) => d.commune === place?.commune);
    return [o.id, near.length === 1 ? String(near[0].id) : ''];
  })));
  const [picked, setPicked] = useState(() => new Set(onlyId ? [onlyId] : []));
  const [open, setOpen] = useState(readOpen);
  const [ship, setShip] = useState(true);
  const [busy, setBusy] = useState(false);

  const checks = useMemo(() => Object.fromEntries(pool.map((o) => [o.id, problemsOf(o, desks[o.id])])), [pool, desks]);
  const chosen = pool.filter((o) => picked.has(o.id));
  const blocked = chosen.filter((o) => checks[o.id].length);
  const ready = chosen.length > 0 && blocked.length === 0;

  const toggle = (id) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOk = pool.filter((o) => !checks[o.id].length);
  const selectAll = () => setPicked(new Set(allOk.map((o) => o.id)));

  const send = async () => {
    if (!ready) return;
    setBusy(true);
    try {
      try { localStorage.setItem(OPEN_KEY, open); } catch { /* stockage bloqué */ }
      const rows = chosen.map((o) => rowOf(o, { deskId: desks[o.id] || null, open }));
      const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', 'h');
      download(buildFile(rows), `yalidine_${stamp}_${chosen.length}-colis.xlsx`);
      await markYalidine(chosen.map((o) => ({ id: o.id, deskId: desks[o.id] ? Number(desks[o.id]) : null, open })), me);
      if (ship) {
        for (const o of chosen) if (o.status === 'confirmée') await setOrderStatus(o.id, 'expédiée', me);
      }
      toast(`Fichier prêt : ${chosen.length} colis. Importez-le maintenant sur Yalidine.`);
      setPicked(new Set());
    } catch {
      toast('Le fichier est téléchargé, mais le suivi des commandes n’a pas été enregistré. Vérifiez la connexion.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open wide onClose={onClose} locked={busy} title="Envoyer à Yalidine"
      sub="Crée le fichier d’importation officiel Yalidine (noms de wilayas et communes vérifiés), à importer en un clic sur yalidine.app."
      footer={(
        <>
          <a className="abtn abtn--line" href={YALIDINE_IMPORT_URL} target="_blank" rel="noreferrer"><Icon name="external" size={16} /> Ouvrir l’import Yalidine</a>
          <span className="asheet__spacer" />
          <Btn icon="truck" busy={busy} disabled={!ready} onClick={send}>
            {chosen.length ? `Télécharger le fichier (${chosen.length} colis)` : 'Choisissez des commandes'}
          </Btn>
        </>
      )}>
      <div className="ayal">
        <ol className="ayal__steps">
          <li>Cochez les commandes à envoyer{onlyId ? '' : ' (seules les commandes confirmées apparaissent)'}.</li>
          <li>Téléchargez le fichier, puis sur Yalidine : <b>Colis › Importer des colis</b>, choisissez le fichier, cochez la case de confirmation et cliquez <b>Importer les colis</b>.</li>
        </ol>

        <div className="ayal__opts">
          <label className="aswitch"><input type="checkbox" checked={open === 'OUI'} onChange={(e) => setOpen(e.target.checked ? 'OUI' : 'NON')} /><span className="aswitch__ui" /> Ouverture du colis autorisée</label>
          <label className="aswitch"><input type="checkbox" checked={ship} onChange={(e) => setShip(e.target.checked)} /><span className="aswitch__ui" /> Passer ces commandes en « Expédiée »</label>
          {!onlyId && <label className="aswitch"><input type="checkbox" checked={showSent} onChange={(e) => setShowSent(e.target.checked)} /><span className="aswitch__ui" /> Afficher aussi celles déjà envoyées</label>}
        </div>

        {pool.length === 0 ? (
          <Empty icon="orders" title="Aucune commande à envoyer">
            Confirmez d’abord les commandes après l’appel à la cliente : elles apparaîtront ici.
          </Empty>
        ) : (
          <>
            {!onlyId && (
              <div className="ayal__bar">
                <span>{pool.length} commande{pool.length > 1 ? 's' : ''} · {allOk.length} prête{allOk.length > 1 ? 's' : ''}</span>
                <button type="button" className="abtn abtn--ghost abtn--sm" onClick={selectAll} disabled={!allOk.length}>Tout cocher</button>
                {picked.size > 0 && <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => setPicked(new Set())}>Tout décocher</button>}
              </div>
            )}
            <ul className="ayal__list">
              {pool.map((o) => {
                const s = o.shipping || {};
                const place = placeOf(s);
                const errs = checks[o.id];
                const options = s.mode === 'bureau' ? desksFor(place) : [];
                return (
                  <li key={o.id} className={`ayal__row${picked.has(o.id) ? ' is-on' : ''}${errs.length ? ' is-bad' : ''}`}>
                    <label className="ayal__pick">
                      <input type="checkbox" checked={picked.has(o.id)} onChange={() => toggle(o.id)} disabled={Boolean(errs.length) && !picked.has(o.id)} aria-label={`Envoyer la commande ${o.number || o.id}`} />
                    </label>
                    <div className="ayal__main">
                      <p className="ayal__top">
                        <b className="num">{o.number || o.id}</b>
                        <span>{o.customer?.fullName}</span>
                        <span className="num">{o.customer?.phone}</span>
                        <b className="num ayal__cod">{fmtDA(o.total || 0)}</b>
                      </p>
                      <p className="ayal__place">
                        {place ? <>Yalidine : <b>{place.commune}</b>, {place.wilaya}</> : <span className="ayal__err">Commune inconnue de Yalidine</span>}
                        {' · '}{s.mode === 'bureau' ? 'Retrait au bureau' : `Domicile${s.address ? ` : ${s.address}` : ''}`}
                      </p>
                      {s.mode === 'bureau' && (
                        <Select value={desks[o.id] || ''} onChange={(v) => setDesks((d) => ({ ...d, [o.id]: v }))} label="Bureau Yalidine" className="aselect--field ayal__desk">
                          <option value="">Choisir le bureau Yalidine…</option>
                          {options.map((d) => <option key={d.id} value={d.id}>{d.commune} · {d.name} ({d.id})</option>)}
                        </Select>
                      )}
                      {o.yalidine && <p className="ayal__sent"><Icon name="check" size={14} /> Déjà envoyée le {fmtDate(millis(o.yalidine.at))}{o.yalidine.by ? ` par ${o.yalidine.by}` : ''}</p>}
                      {errs.length > 0 && <p className="ayal__err"><Icon name="alert" size={14} /> {errs.join(' · ')}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="afield__hint">Montant encaissé : prix des produits + frais de livraison Yalidine (gardez sur le site les mêmes tarifs que Yalidine : la cliente paie alors exactement le total affiché). Commandes à livraison offerte : envoyées en « livraison gratuite », Yalidine prend ses frais sur votre solde, qui doit les couvrir, sinon Yalidine refuse le fichier.</p>
          </>
        )}
      </div>
    </Sheet>
  );
}
