import { useState } from 'react';
import { fmtDA, importCatalog, millis, stockOf, useCollection } from './data.js';
import { Btn, Empty, fmtDate, PageHead, StatusPill, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { Photo } from './media.jsx';
import { useSession } from './session.jsx';
import { stockState, useAdminCatalog } from './store.js';

const DAY = 86_400_000;

function ImportCard() {
  const toast = useToast();
  const [run, setRun] = useState(null);
  const start = async () => {
    setRun({ step: 'desc', done: 0, total: 1 });
    try {
      const n = await importCatalog((p) => setRun(p));
      toast(`${n} produits importés : le panel est prêt.`);
    } catch {
      toast('Import interrompu (connexion). Relancez : il reprend sans doublon.', 'error');
    } finally {
      setRun(null);
    }
  };
  const shown = run ? Math.round(run.step === 'desc' ? (run.done / run.total) * 50 : 50 + (run.done / run.total) * 50) : 0;
  return (
    <section className="apanel aimport" aria-labelledby="imp-title">
      <div>
        <h2 id="imp-title">Importer le catalogue actuel du site</h2>
        <p>Les {run ? run.total : '1 014'} produits déjà en ligne (photos, prix, options, descriptions française et arabe) sont copiés dans le panel. Vous pourrez ensuite tout modifier ici. À faire une seule fois, environ deux minutes.</p>
        {run && (
          <div className="aprogress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown}>
            <span style={{ transform: `scaleX(${shown / 100})` }} />
            <small className="num">{run.step === 'desc' ? `Lecture des descriptions : ${run.done} / ${run.total}` : `Enregistrement : ${run.done} / ${run.total}`}</small>
          </div>
        )}
      </div>
      <Btn icon="package" size="lg" busy={Boolean(run)} onClick={start}>{run ? 'Import en cours…' : 'Importer maintenant'}</Btn>
    </section>
  );
}

export default function Dashboard() {
  const { staff, isAdmin } = useSession();
  const orders = useCollection('orders');
  const { products: all, imported, loading: lc } = useAdminCatalog();
  const loading = orders.loading || lc;

  const list = orders.items.map((o) => ({ ...o, ms: millis(o.createdAt) })).sort((a, b) => b.ms - a.ms);
  const fresh = list.filter((o) => o.status === 'nouvelle');
  const toShip = list.filter((o) => o.status === 'confirmée');
  const products = all.filter((p) => p.active);
  const watch = products.map((p) => [p, stockState(p)]).filter(([, s]) => s);
  const noPhoto = products.filter((p) => p.images.length === 0);

  const now = Date.now();
  const startDay = new Date().setHours(0, 0, 0, 0);
  const today = list.filter((o) => o.ms >= startDay && o.status !== 'annulée');
  const week = list.filter((o) => o.ms >= now - 7 * DAY && !['annulée', 'retournée'].includes(o.status));
  const delivered30 = list.filter((o) => o.ms >= now - 30 * DAY && o.status === 'livrée');
  const hello = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir';
  const todo = fresh.length + toShip.length + watch.length + noPhoto.length;

  return (
    <div className="apage">
      <PageHead title={`${hello}${staff?.name ? `, ${staff.name.split(' ')[0]}` : ''}`}
        sub={loading ? 'Chargement…' : todo ? 'Voici ce qui attend aujourd’hui.' : 'Rien en attente : tout est à jour.'} />

      {!loading && !imported && isAdmin && <ImportCard />}

      <dl className="aledger" aria-busy={loading}>
        <div><dt>Commandes aujourd’hui</dt><dd className="num">{loading ? '–' : today.length}</dd></div>
        <div><dt>Sur 7 jours</dt><dd className="num">{loading ? '–' : `${week.length} · ${fmtDA(week.reduce((s, o) => s + (o.total || 0), 0))}`}</dd></div>
        <div><dt>Encaissé (livrées, 30 j)</dt><dd className="num">{loading ? '–' : fmtDA(delivered30.reduce((s, o) => s + (o.total || 0), 0))}</dd></div>
        <div><dt>Produits en ligne</dt><dd className="num">{loading ? '–' : products.length}</dd></div>
      </dl>

      <div className="adash">
        <section className="apanel" aria-labelledby="todo-orders">
          <header className="apanel__head">
            <h2 id="todo-orders">Commandes à traiter</h2>
            <a href="#/commandes" className="alink">Toutes les commandes <Icon name="arrowRight" size={16} /></a>
          </header>
          {loading ? <SkeletonRows n={4} /> : fresh.length + toShip.length === 0 ? (
            <Empty icon="orders" title="Aucune commande en attente">Les nouvelles commandes du site arrivent ici en direct.</Empty>
          ) : (
            <ul className="arows">
              {[...fresh, ...toShip].slice(0, 8).map((o) => (
                <li key={o.id}>
                  <a href={`#/commandes?o=${encodeURIComponent(o.id)}`} className="arow">
                    <span className="arow__main">
                      <b>{o.customer?.fullName || 'Cliente'}</b>
                      <small>{o.number || o.id} · {o.shipping?.wilaya || '—'} · {fmtDate(o.ms)}</small>
                    </span>
                    <span className="arow__side">
                      <span className="num">{fmtDA(o.total || 0)}</span>
                      <StatusPill status={o.status}>{o.status === 'nouvelle' ? 'À appeler' : 'À expédier'}</StatusPill>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="apanel" aria-labelledby="todo-stock">
          <header className="apanel__head">
            <h2 id="todo-stock">Stock à surveiller</h2>
            <a href="#/stock" className="alink">Gérer le stock <Icon name="arrowRight" size={16} /></a>
          </header>
          {loading ? <SkeletonRows n={4} /> : watch.length + noPhoto.length === 0 ? (
            <Empty icon="warehouse" title="Stock en ordre">Aucune rupture, aucun produit sans photo. Le stock d’un produit est suivi dès que vous saisissez une quantité.</Empty>
          ) : (
            <ul className="arows">
              {[...watch.map(([p, s]) => [p, s.label, s.tone]), ...noPhoto.map((p) => [p, 'Sans photo', 'slate'])]
                .slice(0, 8).map(([p, why, tone]) => (
                  <li key={`${p.id}${why}`}>
                    <a href={`#/${why === 'Sans photo' ? 'produits' : 'stock'}?p=${encodeURIComponent(p.id)}`} className="arow">
                      <span className="arow__thumb"><Photo src={p.images[0]} /></span>
                      <span className="arow__main">
                        <b>{p.name}</b>
                        <small>{p.brand || 'Sans marque'} · {stockOf(p) === null ? 'stock non suivi' : `${stockOf(p)} en stock`}</small>
                      </span>
                      <span className={`apill apill--${tone}`}>{why}</span>
                    </a>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function SkeletonRows({ n = 3 }) {
  return (
    <ul className="arows" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="arow arow--skel"><span className="askel askel--line" /><span className="askel askel--short" /></li>
      ))}
    </ul>
  );
}
