import { useEffect, useState } from 'react';
import './admin.css';
import { SessionProvider, useSession } from './session.jsx';
import { ToastProvider } from './kit.jsx';
import { Icon } from './icons.jsx';
import { useCollection } from './data.js';
import { go, useRoute } from './route.js';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Products from './Products.jsx';
import Stock from './Stock.jsx';
import Orders from './Orders.jsx';
import Categories from './Categories.jsx';
import Brands from './Brands.jsx';
import Shipping from './Shipping.jsx';
import Team from './Team.jsx';
import Carts from './Carts.jsx';

const BASE = import.meta.env.BASE_URL;
const NAV = [
  { to: '', label: 'Tableau de bord', icon: 'dashboard', el: Dashboard },
  { to: 'commandes', label: 'Commandes', icon: 'orders', badge: true, el: Orders },
  { to: 'paniers', label: 'Paniers abandonnés', icon: 'cart', el: Carts },
  { to: 'produits', label: 'Produits', icon: 'package', el: Products },
  { to: 'stock', label: 'Stock', icon: 'warehouse', el: Stock },
  { to: 'categories', label: 'Catégories', icon: 'layers', admin: true, el: Categories },
  { to: 'marques', label: 'Marques', icon: 'tag', el: Brands },
  { to: 'livraison', label: 'Livraison', icon: 'truck', admin: true, el: Shipping },
  { to: 'equipe', label: 'Équipe', icon: 'users', admin: true, el: Team },
];

function Rail({ page, onNavigate }) {
  const { staff, isAdmin, logout } = useSession();
  const { items: orders } = useCollection('orders');
  const fresh = orders.filter((o) => o.status === 'nouvelle').length;
  return (
    <nav className="arail__nav" aria-label="Panel">
      <a href="#/" className="arail__logo" onClick={onNavigate} aria-label="Rzm Beauty, tableau de bord">
        <img src={`${BASE}img/logo-gold.webp`} alt="Rzm Beauty Makeup" width="720" height="580" />
      </a>
      <ul className="arail__list">
        {NAV.filter((n) => !n.admin || isAdmin).map((n) => (
          <li key={n.to}>
            <a href={`#/${n.to}`} className={`arail__link${page === n.to ? ' active' : ''}`} aria-current={page === n.to ? 'page' : undefined} onClick={onNavigate}>
              <Icon name={n.icon} size={19} />
              <span>{n.label}</span>
              {n.badge && fresh > 0 && <b className="arail__badge" aria-label={`${fresh} nouvelles`}>{fresh}</b>}
            </a>
          </li>
        ))}
      </ul>
      <div className="arail__foot">
        <a className="arail__link arail__link--quiet" href={BASE} target="_blank" rel="noreferrer">
          <Icon name="external" size={18} /><span>Voir la boutique</span>
        </a>
        <div className="arail__me">
          <span className="arail__avatar" aria-hidden="true">{(staff?.name || staff?.email || '?').slice(0, 1).toUpperCase()}</span>
          <span className="arail__who">
            <b>{staff?.name || 'Compte'}</b>
            <small>{staff?.role === 'admin' ? 'Administratrice' : 'Employé·e'}</small>
          </span>
          <button type="button" className="arail__out" onClick={logout} aria-label="Se déconnecter" title="Se déconnecter">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </div>
    </nav>
  );
}

function Shell() {
  const { isAdmin } = useSession();
  const [open, setOpen] = useState(false);
  const { page } = useRoute();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [page]);
  useEffect(() => {
    document.documentElement.classList.toggle('adm-locked', open);
    return () => document.documentElement.classList.remove('adm-locked');
  }, [open]);
  const current = NAV.find((n) => n.to === page && (!n.admin || isAdmin));
  useEffect(() => { if (!current) go(''); }, [current]);
  const Page = current?.el || Dashboard;
  return (
    <div className="adm-shell">
      <aside className={`arail${open ? ' is-open' : ''}`}>
        <Rail page={current?.to ?? ''} onNavigate={() => setOpen(false)} />
      </aside>
      {open && <div className="arail-scrim" onClick={() => setOpen(false)} />}
      <header className="atop">
        <button type="button" className="atop__burger" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open}>
          <Icon name="menu" size={22} />
        </button>
        <span className="atop__title">{current?.label || 'Panel'}</span>
        <img className="atop__logo" src={`${BASE}img/logo.webp`} alt="" width="720" height="581" />
      </header>
      <main className="amain" id="contenu">
        <Page />
      </main>
    </div>
  );
}

function Gate() {
  const s = useSession();
  if (s.loading) return <div className="adm-boot" aria-busy="true"><span className="adm-boot__mark" /></div>;
  if (!s.user || !s.staff) return <Login />;
  return <Shell />;
}

export default function AdminApp() {
  return (
    <div className="adm">
      <SessionProvider>
        <ToastProvider>
          <Gate />
        </ToastProvider>
      </SessionProvider>
    </div>
  );
}
