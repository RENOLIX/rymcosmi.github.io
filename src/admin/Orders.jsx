import { useEffect, useMemo, useState } from 'react';
import { Photo } from './media.jsx';
import { setParam, useRoute } from './route.js';
import { clearYalidine, fmtDA as formatDA, deleteOrder, millis, setOrderNote, setOrderStatus, STATUSES, statusLabel, useCollection } from './data.js';
import { Btn, ConfirmBtn, Empty, fmtDate, PageHead, SearchBox, Sheet, StatusPill, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { useSession } from './session.jsx';
import { SkeletonRows } from './Dashboard.jsx';
import YalidineExport from './YalidineExport.jsx';
import { deleteParcel, YALIDINE_LABEL } from './yalidine.js';

const langLabel = (l) => (l === 'ar' ? 'arabe' : 'français');
const intl = (phone) => (phone ? `213${String(phone).replace(/^0/, '')}` : '');
const NEXT = { nouvelle: 'confirmée', 'confirmée': 'expédiée', 'expédiée': 'livrée' };
const NEXT_LABEL = { nouvelle: 'Confirmer la commande', 'confirmée': 'Marquer expédiée', 'expédiée': 'Marquer livrée' };

export default function Orders() {
  const { items, loading, error } = useCollection('orders');
  const { params } = useRoute();
  const [tab, setTab] = useState('nouvelle');
  const [q, setQ] = useState('');
  const openId = params.get('o');
  const yal = params.get('yal'); // « all » ou l’id d’une commande

  const orders = useMemo(() => items.map((o) => ({ ...o, ms: millis(o.createdAt) })).sort((a, b) => b.ms - a.ms), [items]);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s.id, orders.filter((o) => o.status === s.id).length])), [orders]);
  const active = orders.find((o) => o.id === openId);
  const toShip = orders.filter((o) => o.status === 'confirmée' && !o.yalidine).length;

  useEffect(() => { if (!loading && orders.length && counts.nouvelle === 0 && tab === 'nouvelle' && !q) setTab('all'); }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = orders.filter((o) => {
    if (q) {
      const hay = `${o.number || o.id} ${o.customer?.fullName} ${o.customer?.phone} ${o.shipping?.wilaya} ${o.shipping?.commune}`.toLowerCase();
      return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
    }
    return tab === 'all' || o.status === tab;
  });

  return (
    <div className="apage">
      <PageHead title="Commandes" sub={loading ? 'Chargement…' : `${orders.length} commande${orders.length > 1 ? 's' : ''} · ${counts.nouvelle || 0} à confirmer`}>
        <Btn icon="truck" onClick={() => setParam('yal', 'all')} disabled={loading}>Envoyer à Yalidine{toShip ? ` (${toShip})` : ''}</Btn>
      </PageHead>
      <div className="atabs" role="tablist" aria-label="Statut">
        {[{ id: 'all', label: 'Toutes' }, ...STATUSES].map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={tab === s.id && !q} className={`atab${tab === s.id && !q ? ' is-on' : ''}`} onClick={() => { setTab(s.id); setQ(''); }}>
            {s.label}<span className="num">{s.id === 'all' ? orders.length : counts[s.id] || 0}</span>
          </button>
        ))}
      </div>
      <div className="afilters">
        <SearchBox value={q} onChange={setQ} placeholder="Nom, téléphone, n° de commande, wilaya…" />
      </div>

      {error ? (
        <Empty icon="alert" title="Impossible de lire les commandes">Vérifiez la connexion internet, puis rechargez la page.</Empty>
      ) : loading ? <SkeletonRows n={6} /> : list.length === 0 ? (
        <Empty icon="orders" title={q ? 'Aucune commande trouvée' : orders.length ? `Aucune commande « ${statusLabel(tab)} »` : 'Pas encore de commande'}>
          {q ? 'Vérifiez l’orthographe ou cherchez par numéro de téléphone.' : orders.length ? 'Choisissez un autre statut.' : 'Les commandes passées sur le site arrivent ici en direct.'}
        </Empty>
      ) : (
        <div className="atable" role="table" aria-label="Commandes">
          <div className="atable__head" role="row">
            <span role="columnheader">Commande</span><span role="columnheader">Cliente</span><span role="columnheader">Livraison</span>
            <span role="columnheader">Articles</span><span role="columnheader" className="r">Total</span><span role="columnheader">Statut</span>
          </div>
          {list.map((o) => (
            <button key={o.id} type="button" role="row" className={`atable__row${o.status === 'nouvelle' ? ' is-new' : ''}`} onClick={() => setParam('o', o.id)}>
              <span role="cell" className="atable__id"><b className="num">{o.number || o.id}</b><small>{fmtDate(o.ms)}</small></span>
              <span role="cell"><b>{o.customer?.fullName || '—'}</b><small className="num">{o.customer?.phone}</small></span>
              <span role="cell"><b>{o.shipping?.wilaya}</b><small>{o.shipping?.commune} · {o.shipping?.mode === 'bureau' ? 'Bureau' : 'Domicile'}</small></span>
              <span role="cell" className="num">{(o.items || []).reduce((s, i) => s + (i.qty || 0), 0)} art.</span>
              <span role="cell" className="r num"><b>{formatDA(o.total || 0)}</b></span>
              <span role="cell"><StatusPill status={o.status}>{statusLabel(o.status)}</StatusPill>{o.yalidine && <small className="ayal__tag">Yalidine</small>}</span>
            </button>
          ))}
        </div>
      )}

      {openId && !yal && (
        <OrderSheet key={openId} order={active} loading={loading} onClose={() => setParam('o', null)} />
      )}
      {yal && !loading && (
        <YalidineExport orders={orders} onlyId={yal === 'all' ? null : yal} onClose={() => setParam('yal', null)} />
      )}
    </div>
  );
}

function OrderSheet({ order, loading, onClose }) {
  const { me, isAdmin } = useSession();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState(order?.adminNote || '');
  const [noteSaved, setNoteSaved] = useState(true);
  useEffect(() => { if (noteSaved) setNote(order?.adminNote || ''); }, [order?.adminNote]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order) {
    return (
      <Sheet open title="Commande" onClose={onClose}>
        {loading ? <SkeletonRows n={5} /> : <Empty icon="orders" title="Commande introuvable">Elle a peut-être été supprimée.</Empty>}
      </Sheet>
    );
  }

  const change = async (status) => {
    setBusy(status);
    try {
      await setOrderStatus(order.id, status, me);
      toast(`Commande ${statusLabel(status).toLowerCase()}.${status === 'confirmée' ? ' Stock mis à jour.' : ['annulée', 'retournée'].includes(status) && order.stockApplied ? ' Articles remis en stock.' : ''}`);
    } catch {
      toast('Changement impossible. Vérifiez la connexion et réessayez.', 'error');
    } finally {
      setBusy('');
    }
  };
  const saveNote = async () => {
    try { await setOrderNote(order.id, note.trim()); setNoteSaved(true); toast('Note enregistrée.'); } catch { toast('Note non enregistrée.', 'error'); }
  };
  const remove = async () => {
    setBusy('delete');
    try { await deleteOrder(order.id); toast('Commande supprimée.'); onClose(); } catch { toast('Suppression impossible.', 'error'); setBusy(''); }
  };
  const dropParcel = async () => {
    setBusy('yal');
    try {
      const r = await deleteParcel(order.yalidine.tracking);
      if (!r.ok) { toast(`Colis non supprimé : il n’est peut-être plus « en préparation ». ${r.message || ''}`, 'error'); return; }
      await clearYalidine(order.id);
      toast('Colis supprimé chez Yalidine.');
    } catch {
      toast('Yalidine ne répond pas. Réessayez.', 'error');
    } finally {
      setBusy('');
    }
  };
  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); toast(`${what} copié.`); } catch { /* presse-papiers refusé */ }
  };

  const c = order.customer || {};
  const s = order.shipping || {};
  const address = [s.address, s.commune, s.wilaya].filter(Boolean).join(', ');
  const next = NEXT[order.status];
  const history = Array.isArray(order.history) ? [...order.history].reverse() : [];

  return (
    <Sheet open onClose={onClose} title={`Commande ${order.number || order.id}`}
      sub={`Passée le ${fmtDate(order.ms)} · paiement à la livraison${order.lang ? ` · site en ${langLabel(order.lang)}` : ''}`}
      footer={(
        <>
          {isAdmin && <ConfirmBtn onConfirm={remove} busy={busy === 'delete'} confirmLabel="Oui, supprimer">Supprimer</ConfirmBtn>}
          <span className="asheet__spacer" />
          {next && <Btn icon="check" busy={busy === next} onClick={() => change(next)}>{NEXT_LABEL[order.status]}</Btn>}
        </>
      )}>
      <div className="aorder">
        <section className="aorder__status">
          <StatusPill status={order.status}>{statusLabel(order.status)}</StatusPill>
          <p>{STATUSES.find((x) => x.id === order.status)?.hint}</p>
          <div className="astatus-pick" role="group" aria-label="Changer le statut">
            {STATUSES.map((st) => (
              <button key={st.id} type="button" className={`astatus-pick__btn${order.status === st.id ? ' is-on' : ''}`} aria-pressed={order.status === st.id}
                disabled={Boolean(busy) || order.status === st.id} onClick={() => change(st.id)}>
                {busy === st.id ? <span className="abtn__spin" aria-hidden="true" /> : null}{st.label}
              </button>
            ))}
          </div>
        </section>

        <section className="aorder__block">
          <h3>Cliente</h3>
          <p className="aorder__big">{c.fullName}</p>
          <p className="num">{c.phone}{c.email ? <> · {c.email}</> : null}</p>
          <div className="aorder__acts">
            {c.phone && <a className="abtn abtn--ink abtn--sm" href={`tel:${c.phone}`}><Icon name="phone" size={16} /> Appeler</a>}
            {c.phone && <a className="abtn abtn--line abtn--sm" href={`https://wa.me/${intl(c.phone)}`} target="_blank" rel="noreferrer"><Icon name="message" size={16} /> WhatsApp</a>}
            {c.phone && <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => copy(c.phone, 'Numéro')}><Icon name="copy" size={16} /> Copier</button>}
          </div>
        </section>

        <section className="aorder__block">
          <h3>Livraison</h3>
          <dl className="adl">
            <div><dt>Wilaya</dt><dd>{s.wilayaCode} · {s.wilaya}</dd></div>
            <div><dt>Commune</dt><dd>{s.commune}</dd></div>
            <div><dt>Mode</dt><dd>{s.mode === 'bureau' ? 'Retrait au bureau du livreur' : 'À domicile'}</dd></div>
            {s.address && <div><dt>Adresse</dt><dd>{s.address}</dd></div>}
            <div><dt>Frais</dt><dd className="num">{s.fee ? formatDA(s.fee) : 'Offerts'}</dd></div>
          </dl>
          <button type="button" className="abtn abtn--ghost abtn--sm" onClick={() => copy(`${c.fullName} · ${c.phone}\n${address}`, 'Adresse')}><Icon name="copy" size={16} /> Copier pour le livreur</button>
        </section>

        <section className="aorder__block">
          <h3>Yalidine</h3>
          {order.yalidine
            ? <p className="ayal__sent"><Icon name="check" size={14} /> {order.yalidine.tracking ? 'Colis créé chez Yalidine' : 'Envoyée dans un fichier Yalidine'} le {fmtDate(millis(order.yalidine.at))}{order.yalidine.by ? ` par ${order.yalidine.by}` : ''}{order.yalidine.deskId ? ` · bureau ${order.yalidine.deskId}` : ''}</p>
            : <p className="afield__hint">Pas encore envoyée à Yalidine.</p>}
          {order.yalidine?.tracking && (
            <div className="aorder__acts">
              <a className="abtn abtn--ink abtn--sm" href={order.yalidine.label || YALIDINE_LABEL(order.yalidine.tracking)} target="_blank" rel="noreferrer"><Icon name="printer" size={16} /> Bordereau {order.yalidine.tracking}</a>
              <ConfirmBtn size="sm" onConfirm={dropParcel} busy={busy === 'yal'} confirmLabel="Oui, supprimer chez Yalidine">Supprimer le colis</ConfirmBtn>
            </div>
          )}
          {!order.yalidine?.tracking && <Btn variant="line" size="sm" icon="truck" onClick={() => setParam('yal', order.id)}>{order.yalidine ? 'Renvoyer à Yalidine' : 'Envoyer à Yalidine'}</Btn>}
        </section>

        <section className="aorder__block">
          <h3>Articles</h3>
          <ul className="aorder__items">
            {(order.items || []).map((it, i) => (
              <li key={i}>
                <span className="aorder__thumb"><Photo src={it.image} /></span>
                <span className="aorder__item">
                  <b>{it.productId ? <a href={`${import.meta.env.BASE_URL}produit/${it.productId}`} target="_blank" rel="noreferrer">{it.name}</a> : it.name}</b>
                  <small>{[it.brand, it.option || it.volume].filter(Boolean).join(' · ')}{it.brand || it.option || it.volume ? ' · ' : ''}{it.qty} × <span className="num">{formatDA(it.unitPrice || 0)}</span></small>
                </span>
                <span className="num">{formatDA(it.lineTotal || 0)}</span>
              </li>
            ))}
          </ul>
          <dl className="aorder__sum">
            <div><dt>Sous-total</dt><dd className="num">{formatDA(order.subtotal || 0)}</dd></div>
            <div><dt>Livraison</dt><dd className="num">{s.fee ? formatDA(s.fee) : 'Offerte'}</dd></div>
            <div className="is-total"><dt>À encaisser</dt><dd className="num">{formatDA(order.total || 0)}</dd></div>
          </dl>
          <p className="afield__hint">{order.stockApplied ? 'Ces articles sont déduits du stock.' : 'Le stock sera déduit à la confirmation.'}</p>
        </section>

        {order.note && (
          <section className="aorder__block">
            <h3>Message de la cliente</h3>
            <p className="aorder__note">{order.note}</p>
          </section>
        )}

        <section className="aorder__block">
          <h3>Note interne</h3>
          <textarea className="ainput" rows={3} value={note} onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }} placeholder="Ex : rappeler demain matin, cliente absente…" aria-label="Note interne" />
          {!noteSaved && <Btn variant="line" size="sm" onClick={saveNote}>Enregistrer la note</Btn>}
        </section>

        {history.length > 0 && (
          <section className="aorder__block">
            <h3>Historique</h3>
            <ol className="ahistory">
              {history.map((h, i) => (
                <li key={i}><StatusPill status={h.status}>{statusLabel(h.status)}</StatusPill><span>{fmtDate(Date.parse(h.at))}{h.by ? ` · ${h.by}` : ''}</span></li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </Sheet>
  );
}
