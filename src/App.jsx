import { useEffect, useState } from 'react';
import { BRANDS_KBEAUTY } from './data.js';
import { useRoute } from './store.jsx';
import { AnnounceBar, BrandMarquee, CartDrawer, Footer, Header, MenuDrawer, SearchPanel, Toast } from './ui.jsx';
import { CartPage, Checkout, Contact, Delivery, Home, NotFound, ProductPage, Shop, Terms, Thanks } from './pages.jsx';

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
  return <NotFound />;
}

export default function App() {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const { path } = useRoute();
  useEffect(() => { setMenu(false); setSearch(false); }, [path]);
  return (
    <>
      <a className="skip" href="#main">Aller au contenu</a>
      <AnnounceBar />
      <Header onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} />
      <BrandMarquee brands={BRANDS_KBEAUTY} label="Marques coréennes" />
      <main id="main" key={path}>
        <Page />
      </main>
      <Footer />
      <MenuDrawer open={menu} onClose={() => setMenu(false)} />
      <SearchPanel open={search} onClose={() => setSearch(false)} />
      <CartDrawer />
      <Toast />
    </>
  );
}
