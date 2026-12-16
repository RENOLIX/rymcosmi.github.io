import { useCallback, useEffect, useMemo, useState } from 'react';
import { fmtDA } from './data.js';
import { Btn, ConfirmBtn, Empty, fmtDate, PageHead, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { SkeletonRows } from './Dashboard.jsx';
import { relay, relayError } from './yalidine.js';

/* Paniers abandonnés : clientes qui ont saisi leur numéro dans le formulaire de commande
   sans valider. Déposés par le site sur le relais Rzm, lus ici avec la connexion du panel. */
const TABS = [
  { id: 'nouveau', label: 'À relancer' },
  { id: 'contacte', label: 'Contactées' },
  { id: 'perdu', label: 'Perdus' },
  { id: 'done', label: 'Commandés' },
];
const FRESH = 20 * 60 * 1000; // moins de 20 min : la cliente remplit peut-être encore le formulaire

const intl = (phone) => `213${String(phone).replace(/^0/, '')}`;
const ago = (ms) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return `il y a ${d} jour${d > 1 ? 's' : ''}`;
};

function message(c) {
  const first = (c.name || '').split(' ')[0];
  const list = c.items.map((i) => `${i.brand ? `${i.brand} ` : ''}${i.name}`).join(', ');
  if (c.lang === 'ar') {
    return `السلام عليكم ${first} 🌸\nمعك Rzm Beauty. لاحظنا أنك لم تكملي طلبك (${list}).\nهل تحتاجين مساعدة أو معلومة؟ يمكننا تأكيد الطلب معك هنا مباشرة. الدفع عند الاستلام.`;
  }
  return `Bonjour ${first} 🌸\nC’est Rzm Beauty. Vous n’avez pas terminé votre commande (${list}).\nAvez-vous une question ? On peut la confirmer ensemble ici, paiement à la livraison.`;
}

export default function Carts() {
  const toast = useToast();
  const [carts, setCarts] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('nouveau');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const r = await relay({ action: 'carts' });
      if (!r?.ok) { setError(relayError(r?.error, r?.message)); return; }
      setCarts(r.carts || []);
    } catch {
      setError('Impossible de joindre le relais. Vérifiez la connexion.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => {
    const g = { nouveau: [], contacte: [], perdu: [], done: [] };
    for (const c of carts || []) g[c.done ? 'done' : c.state in g ? c.state : 'nouveau'].push(c);
    return g;
  }, [carts]);
  const list = groups[tab] || [];
  const lost = groups.nouveau.reduce((s, c) => s + (c.total || 0), 0);

  const mark = async (c, state) => {
    setBusy(c.id + state);
    try {
      const r = await relay({ action: 'cartMark', id: c.id, state });
      if (!r?.ok) throw new Error();
      setCarts((all) => all.map((x) => (x.id === c.id ? { ...x, state } : x)));
      toast(state === 'contacte' ? 'Panier marqué « contactée ».' : state === 'perdu' ? 'Panier classé « perdu ».' : 'Panier remis à relancer.');
    } catch {
      toast('Changement impossible. Réessayez.', 'error');
    } finally { setBusy(''); }
  };
  const remove = async (c) => {
    setBusy(c.id + 'del');
    try {
      const r = await relay({ action: 'cartDelete', id: c.id });
      if (!r?.ok) throw new Error();
      setCarts((all) => all.filter((x) => x.id !== c.id));
      toast('Panier supprimé.');
    } catch {
      toast('Suppression impossible. Réessayez.', 'error');
    } finally { setBusy(''); }
  };

  return (
    <div className="apage">
      <PageHead title="Paniers abandonnés"
        sub={carts ? `${groups.nouveau.length} à relancer · ${fmtDA(lost)} en attente` : 'Clientes qui ont commencé la commande sans la valider'}>
        <Btn variant="line" onClick={() => { setCarts(null); load(); }}>Actualiser</Btn>
      </PageHead>
      <div className="atabs" role="tablist" aria-label="Statut">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`atab${tab === t.id ? ' is-on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}<span className="num">{groups[t.id]?.length || 0}</span>
          </button>
        ))}
      </div>

      {error ? (
        <Empty icon="alert" title="Paniers indisponibles" action={<Btn variant="line" onClick={load}>Réessayer</Btn>}>{error}</Empty>
      ) : !carts ? <SkeletonRows n={4} /> : list.length === 0 ? (
        <Empty icon="orders" title={tab === 'nouveau' ? 'Aucun panier à relancer' : 'Rien ici pour le moment'}>
          {tab === 'nouveau' ? 'Dès qu’une cliente saisit son numéro sans valider sa commande, son panier apparaît ici.' : 'Choisissez un autre onglet.'}
        </Empty>
      ) : (
        <ul className="acarts">
          {list.map((c) => {
            const fresh = !c.done && Date.now() - c.last < FRESH;
            return (
              <li key={c.id} className="acart">
                <div className="acart__head">
                  <div>
                    <p className="acart__name">{c.name || 'Sans nom'} <span className="num">{c.phone}</span></p>
                    <p className="acart__meta">
                      {[c.wilaya, c.commune].filter(Boolean).join(' · ') || 'Wilaya non choisie'}
                      {' · '}{c.mode === 'bureau' ? 'Bureau' : 'Domicile'}
                      {c.lang === 'ar' ? ' · arabe' : ''}
                    </p>
                  </div>
                  <div className="acart__when">
                    <b className="num">{fmtDA(c.total || c.subtotal || 0)}</b>
                    <small title={fmtDate(c.last)}>{ago(c.last)}</small>
                    {fresh && <span className="apill apill--amber">En train de remplir</span>}
                    {c.done && <span className="apill apill--sage">Commande {c.order}</span>}
                  </div>
                </div>
                <ul className="acart__items">
                  {c.items.map((i, k) => (
                    <li key={k}><span>{i.qty} × {i.brand ? <b>{i.brand} </b> : null}{i.name}</span><span className="num">{fmtDA(i.price * i.qty)}</span></li>
                  ))}
                </ul>
                {(c.address || c.note) && <p className="acart__meta">{c.address}{c.address && c.note ? ' · ' : ''}{c.note ? `« ${c.note} »` : ''}</p>}
                {!c.done && (
                  <div className="aorder__acts">
                    <a className="abtn abtn--ink abtn--sm" href={`tel:${c.phone}`}><Icon name="phone" size={16} /> Appeler</a>
                    <a className="abtn abtn--line abtn--sm" href={`https://wa.me/${intl(c.phone)}?text=${encodeURIComponent(message(c))}`} target="_blank" rel="noreferrer"><Icon name="message" size={16} /> WhatsApp</a>
                    {c.state !== 'contacte' && <Btn variant="ghost" size="sm" icon="check" busy={busy === c.id + 'contacte'} onClick={() => mark(c, 'contacte')}>Contactée</Btn>}
                    {c.state !== 'perdu' && <Btn variant="ghost" size="sm" icon="x" busy={busy === c.id + 'perdu'} onClick={() => mark(c, 'perdu')}>Perdu</Btn>}
                    {c.state !== 'nouveau' && <Btn variant="ghost" size="sm" busy={busy === c.id + 'nouveau'} onClick={() => mark(c, 'nouveau')}>À relancer</Btn>}
                    <span className="asheet__spacer" />
                    <ConfirmBtn size="sm" onConfirm={() => remove(c)} busy={busy === c.id + 'del'} confirmLabel="Oui, supprimer">Supprimer</ConfirmBtn>
                  </div>
                )}
                {c.done && (
                  <div className="aorder__acts">
                    <a className="abtn abtn--line abtn--sm" href={`#/commandes?o=${encodeURIComponent(c.order)}`}><Icon name="orders" size={16} /> Voir la commande</a>
                    <span className="asheet__spacer" />
                    <ConfirmBtn size="sm" onConfirm={() => remove(c)} busy={busy === c.id + 'del'} confirmLabel="Oui, supprimer">Supprimer</ConfirmBtn>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="afield__hint">Un panier apparaît dès que la cliente saisit un numéro valide dans le formulaire de commande. S’il commande ensuite, il passe tout seul dans « Commandés ». Les paniers sont gardés 45 jours.</p>
    </div>
  );
}
