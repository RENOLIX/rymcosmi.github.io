import { Component, useEffect, useRef, useState } from 'react';
import { startCloud, useCatalog } from './data.js';
import { go, useRoute, useStore } from './store.jsx';
import { AnnounceBar, CartDrawer, Footer, GlassButton, Header, MenuDrawer, SearchPanel, Toast, WhatsAppFloat } from './ui.jsx';
import { Brands, CartPage, Checkout, Contact, Delivery, Home, NotFound, ProductPage, Shop, Terms, Thanks } from './pages.jsx';
import { t, useLang } from './i18n.js';
import { pageView } from './pixel.js';

function Page() {
  const { parts } = useRoute();
  const [a, b] = parts;
  if (!a) return <Home />;
  if (a === 'boutique' && !b) return <Shop />;
  if (a === 'produit' && b) return <ProductPage slug={b} />;
  if (a === 'panier') return <CartPage />;
  if (a === 'commande') return <Checkout />;
  if (a === 'merci') return <Thanks />;
  if (a === 'contact') return <Contact />;
  if (a === 'livraison') return <Delivery />;
  if (a === 'conditions') return <Terms />;
  if (a === 'marques') return <Brands />;
  return <NotFound />;
}

/* Filet de sécurité : si une page plante, on affiche un message au lieu d’un écran blanc,
   et on recharge une fois automatiquement (souvent une ancienne version gardée en cache). */
class Safe extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) {
    console.error(error);
    try {
      const k = 'rzm_reload';
      const last = Number(sessionStorage.getItem(k)) || 0;
      if (Date.now() - last > 60000) { sessionStorage.setItem(k, String(Date.now())); window.location.reload(); }
    } catch { /* stockage bloqué */ }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page thanks">
        <h1 className="h1">{t('Un petit souci d’affichage')}</h1>
        <p className="thanks__lead">{t('Rechargez la page pour continuer vos achats.')}</p>
        <GlassButton variant="rose" onClick={() => window.location.reload()}>{t('Recharger')}</GlassButton>
      </div>
    );
  }
}

/* Barre de navigation en verre liquide (« effet glace »), en bas de l'écran sur téléphone et tablette */
const TABS = [
  { id: 'home', to: '/', label: 'Accueil', icon: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
  { id: 'shop', to: '/boutique', label: 'Boutique', icon: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>' },
  { id: 'search', label: 'Recherche', icon: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>' },
  { id: 'cart', to: '/panier', label: 'Panier', icon: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>' },
  { id: 'contact', to: '/contact', label: 'Contact', icon: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>' },
];
const tabFor = (a) => (!a ? 'home' : a === 'boutique' || a === 'produit' || a === 'marques' ? 'shop' : a === 'panier' ? 'cart' : a === 'contact' ? 'contact' : null);

function TabBar({ onSearch, onCloseSearch, search }) {
  const { parts } = useRoute();
  const { count } = useStore();
  const bar = useRef(null);
  const cur = tabFor(parts[0]);
  const curRef = useRef(cur);
  curRef.current = cur;
  useEffect(() => {
    if (bar.current || !window.LiquidTabbar) return;
    bar.current = window.LiquidTabbar.create({
      tabs: TABS.map((x) => ({ ...x, label: t(x.label) })), active: curRef.current || 'home', label: t('Navigation principale'),
      onSelect: (id) => {
        if (id === 'search') { onSearch(); return; }
        onCloseSearch();
        const t = TABS.find((x) => x.id === id);
        if (t?.to) go(t.to);
      },
    });
    document.body.classList.add('has-glassbar');
  }, [onSearch]);
  useEffect(() => { if (bar.current) bar.current.select(search ? 'search' : cur || 'home'); }, [cur, search]);
  useEffect(() => { bar.current?.badge('cart', count); }, [count]);
  const lang = useLang();
  useEffect(() => { bar.current?.setLabels(Object.fromEntries(TABS.map((x) => [x.id, t(x.label)]))); }, [lang]);
  useEffect(() => { bar.current?.hide(parts[0] === 'commande'); }, [parts]);
  return null;
}

export default function App() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const { path } = useRoute();
  useCatalog(); // catalogue en ligne (panel) : tout se redessine quand il arrive
  useEffect(() => { startCloud(); }, []);
  useLang(); // toute l'interface se met à jour quand la langue change
  useEffect(() => { setMenu(false); setSearch(false); }, [path]);
  const { query } = useRoute();
  const qs = query.toString();
  useEffect(() => { pageView(); }, [path, qs]); // Meta Pixel : le pixel compte lui-même les changements de page
  const openSearch = useRef(() => setSearch(true)).current;
  const closeSearch = useRef(() => setSearch(false)).current;
  // la barre en verre reste au-dessus du voile de la recherche (effet visible, onglets cliquables)
  useEffect(() => { document.body.classList.toggle('search-open', search); }, [search]);
  return (
    <>
      <a className="skip" href="#main">{t('Aller au contenu')}</a>
      <AnnounceBar />
      <Header onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} />
      <main id="main" key={path}>
        <Safe><Page /></Safe>
      </main>
      <Footer />
      <MenuDrawer open={menu} onClose={() => setMenu(false)} />
      <SearchPanel open={search} onClose={() => setSearch(false)} />
      <CartDrawer />
      <WhatsAppFloat />
      <Toast />
      <TabBar onSearch={openSearch} onCloseSearch={closeSearch} search={search} />
    </>
  );
}
