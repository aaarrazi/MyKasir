import { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { api, getToken, setToken } from './lib/api';
import { hapticTap } from './lib/haptics';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import ConfirmSheet from './components/ConfirmSheet';
import Toast from './components/Toast';
import InstallBanner from './components/InstallBanner';
import ActivatePage from './pages/ActivatePage';
import AuthPage from './pages/AuthPage';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import PosPage from './pages/PosPage';
import CartPage from './pages/CartPage';
import ItemsPage from './pages/ItemsPage';
import HistoryPage from './pages/HistoryPage';
import QrisPage from './pages/QrisPage';
import CalcPage from './pages/CalcPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  const [license, setLicense] = useState(null);
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeShop, setActiveShop] = useState(null);
  const [page, setPage] = useState('home');

  // State Keranjang dipusatkan di App agar tetap tersimpan saat pindah menu Kasir <-> Keranjang
  const [cart, setCart] = useState([]);

  // Native-feel Toast & ConfirmSheet state
  const [toast, setToast] = useState(null);
  const [confirmConfig, setConfirmConfig] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const askConfirm = useCallback((config) => {
    setConfirmConfig(config);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function checkSession() {
      try {
        const savedLicense = await api.getLicense();
        if (mounted) setLicense(savedLicense);
        if (!savedLicense) return;

        const token = getToken();
        if (!token) return;
        try {
          const data = await api.me();
          if (mounted) setUser(data.user);
        } catch {
          setToken(null);
        }
      } finally {
        if (mounted) setCheckingAuth(false);
      }
    }
    checkSession();
    return () => {
      mounted = false;
    };
  }, []);

  const cartCount = cart.reduce((sum, c) => sum + (c.satuan === 'kg' ? 1 : c.qty), 0);

  function handleAddItemToCart(item, qtyToAdd = 1) {
    hapticTap();
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === item.id);
      if (idx >= 0) {
        const updated = [...prev];
        const nextQty =
          item.satuan === 'kg'
            ? Math.round((updated[idx].qty + qtyToAdd) * 100) / 100
            : updated[idx].qty + qtyToAdd;
        updated[idx] = { ...updated[idx], qty: nextQty };
        return updated;
      }
      return [
        ...prev,
        {
          id: item.id,
          nama: item.nama,
          harga: item.harga,
          satuan: item.satuan,
          gambar: item.gambar,
          qty: qtyToAdd,
        },
      ];
    });
  }

  function handleUpdateCartQty(index, delta) {
    hapticTap();
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const step = target.satuan === 'kg' ? delta * 0.5 : delta;
      const nextQty = Math.round((target.qty + step) * 100) / 100;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      return prev.map((c, i) => (i === index ? { ...c, qty: nextQty } : c));
    });
  }

  function handleRemoveCartItem(index) {
    hapticTap();
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAdjustCartItemQty(itemId, delta) {
    const idx = cart.findIndex((c) => c.id === itemId);
    if (idx >= 0) handleUpdateCartQty(idx, delta);
  }

  function handleLogout() {
    askConfirm({
      title: 'Keluar dari MyKasir?',
      message: 'Anda bisa masuk kembali kapan saja menggunakan Nomor HP dan PIN Anda.',
      confirmLabel: 'Ya, Keluar',
      danger: true,
      onConfirm: () => {
        setToken(null);
        setUser(null);
        setActiveShop(null);
        setCart([]);
        setPage('home');
        showToast('Berhasil keluar dari akun.', 'info');
      },
    });
  }

  function handleSelectShop(shop) {
    setActiveShop(shop);
    setCart([]);
    setPage('dashboard');
    document.body.style.overflow = '';
    window.scrollTo(0, 0);
  }

  function handleNavigate(nextPage) {
    setPage(nextPage);
    document.body.style.overflow = '';
    window.scrollTo(0, 0);
  }

  function handleSwitchShop() {
    setActiveShop(null);
    setCart([]);
    setPage('home');
    document.body.style.overflow = '';
    window.scrollTo(0, 0);
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-[#7C7C7C]">
        <Loader2 className="w-10 h-10 animate-spin text-[#53B175] mb-3" />
        <p className="font-bold text-base text-[#181725]">Memuat MyKasir...</p>
      </div>
    );
  }

  const showBottomNav = Boolean(user && activeShop && page !== 'home' && page !== 'profile');

  return (
    <div className="min-h-dvh sm:max-w-6xl sm:mx-auto sm:px-6 sm:py-5">
      <Toast toast={toast} />
      <ConfirmSheet config={confirmConfig} onCancel={() => setConfirmConfig(null)} />

      {!license ? (
        <ActivatePage
          onActivated={(lic) => {
            setLicense(lic);
            showToast('Lisensi Pro aktif! Silakan buat atau masuk akun Anda.');
          }}
        />
      ) : !user ? (
        <AuthPage
          licenseCode={license.code}
          onAuthSuccess={(u, meta) => {
            setUser(u);
            setPage('home');
            showToast(meta?.isNew ? `Akun dibuat! Selamat datang, ${u.name}!` : `Selamat datang, ${u.name}!`);
          }}
        />
      ) : (
        <>
          <Header
            user={user}
            activeShop={page !== 'home' ? activeShop : null}
            onSwitchShop={handleSwitchShop}
            onOpenProfile={() => handleNavigate('profile')}
            onLogout={handleLogout}
          />

          <main key={page} className="animate-page-in px-3.5 sm:px-0">
            <InstallBanner />

            {page === 'profile' && (
              <ProfilePage
                user={user}
                license={license}
                onUserUpdate={(updated) => setUser(updated)}
                onDataRestored={() => {
                  setActiveShop(null);
                  setCart([]);
                  handleNavigate('home');
                }}
                onBack={() => handleNavigate(activeShop ? 'dashboard' : 'home')}
                onLogout={handleLogout}
                showToast={showToast}
                askConfirm={askConfirm}
              />
            )}

            {page === 'home' && (
              <HomePage
                user={user}
                onSelectShop={handleSelectShop}
                showToast={showToast}
              />
            )}

            {page === 'dashboard' && activeShop && (
              <DashboardPage
                shop={activeShop}
                onNavigate={handleNavigate}
                onBackToShops={handleSwitchShop}
              />
            )}

            {page === 'pos' && activeShop && (
              <PosPage
                shop={activeShop}
                cart={cart}
                onAddItem={handleAddItemToCart}
                onAdjustItemQty={handleAdjustCartItemQty}
                onGoToCart={() => handleNavigate('cart')}
                onBack={() => handleNavigate('dashboard')}
                showToast={showToast}
              />
            )}

            {page === 'cart' && activeShop && (
              <CartPage
                shop={activeShop}
                cart={cart}
                onUpdateQty={handleUpdateCartQty}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={() => setCart([])}
                onCartCompleted={() => setCart([])}
                onGoToPos={() => handleNavigate('pos')}
                onBack={() => handleNavigate('pos')}
                showToast={showToast}
                askConfirm={askConfirm}
              />
            )}

            {page === 'items' && activeShop && (
              <ItemsPage
                shop={activeShop}
                onBack={() => handleNavigate('dashboard')}
                showToast={showToast}
                askConfirm={askConfirm}
              />
            )}

            {page === 'history' && activeShop && (
              <HistoryPage
                shop={activeShop}
                onBack={() => handleNavigate('dashboard')}
                showToast={showToast}
              />
            )}

            {page === 'qris' && activeShop && (
              <QrisPage
                shop={activeShop}
                onBack={() => handleNavigate('dashboard')}
                showToast={showToast}
                askConfirm={askConfirm}
              />
            )}

            {page === 'calc' && activeShop && (
              <CalcPage onBack={() => handleNavigate('dashboard')} />
            )}
          </main>

          {showBottomNav && (
            <BottomNav currentPage={page} onNavigate={handleNavigate} cartCount={cartCount} />
          )}
        </>
      )}
    </div>
  );
}
