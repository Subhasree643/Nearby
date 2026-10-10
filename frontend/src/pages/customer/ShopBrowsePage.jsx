import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import {
  Store,
  Search,
  Clock,
  MapPin,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  ArrowLeft,
  X
} from 'lucide-react';

const CATEGORIES = [
  { id: 'ALL', labelKey: 'allCategories' },
  { id: 'GROCERY', labelKey: 'groceries' },
  { id: 'SWEETS', labelKey: 'sweetsSnacks' },
  { id: 'PHARMACY', labelKey: 'pharmacy' },
  { id: 'BAKERY', labelKey: 'bakery' }
];

export const ShopBrowsePage = () => {
  const navigate = useNavigate();
  const { currentUser, showToast } = useApp();
  const { t } = useLanguage();

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selected Store Modal / Drill-down
  const [selectedShop, setSelectedShop] = useState(null);
  const [cart, setCart] = useState({}); // { [productId]: { product, count } }
  const [catalogSearch, setCatalogSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  useEffect(() => {
    loadShops();
  }, []);

  const loadShops = async () => {
    try {
      setLoading(true);
      const res = await api.getShops();
      if (res.success && Array.isArray(res.data)) {
        setShops(res.data);
      }
    } catch (err) {
      console.error('Failed to load shops:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredShops = shops.filter((shop) => {
    if (!shop) return false;
    const shopName = shop.name || shop.shopName || '';
    const shopAddr = typeof shop.address === 'string' ? shop.address : (shop.address?.area || shop.address?.street || '');
    const q = (searchQuery || '').toLowerCase();
    const matchesCat =
      selectedCategory === 'ALL' ||
      (shop.category && String(shop.category).toUpperCase().includes(selectedCategory));
    const matchesSearch =
      shopName.toLowerCase().includes(q) ||
      shopAddr.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  // Cart operations
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev[product.id];
      const count = existing ? existing.count + 1 : 1;
      return {
        ...prev,
        [product.id]: { product, count }
      };
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.count <= 1) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return {
        ...prev,
        [productId]: { ...existing, count: existing.count - 1 }
      };
    });
  };

  const cartItems = Object.values(cart);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price * item.count, 0);
  const minOrderMet = selectedShop ? cartTotal >= (selectedShop.minimumOrder || 0) : true;

  const handleCheckoutShopOrder = async () => {
    if (!selectedShop) return;
    if (!minOrderMet) {
      showToast('error', `Minimum order for ${selectedShop.name} is ${FORMAT_RUPEE(selectedShop.minimumOrder)}.`);
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const itemsPayload = cartItems.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.count
      }));

      const res = await api.createShopOrder({
        shopId: selectedShop.id,
        items: itemsPayload,
        dropAddress: {
          street: 'Selected Delivery Address',
          area: 'Customer Locality',
          city: '',
          contactName: currentUser?.fullName || 'Customer',
          contactPhone: currentUser?.phone || '9876543210'
        },
        paymentMethod: 'COD'
      });

      if (res.success && res.data) {
        showToast('success', 'Shop order placed successfully! Shop merchant is packing your order.');
        setCart({});
        setSelectedShop(null);
        navigate('/customer/tracking', { state: { newOrderId: res.data.id } });
      } else {
        showToast('error', res.message || 'Failed to place shop order.');
      }
    } catch (err) {
      showToast('error', 'Network error placing shop order.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-500/10 via-cyan-500/10 to-transparent p-6 sm:p-8 rounded-3xl border border-teal-500/20">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 mb-3">
            <Store className="w-3.5 h-3.5" />
            <span>Hyperlocal Merchant Network</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 dark:text-white tracking-tight">
            {t('browseShops')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t('browseShopsSubtitle')}
          </p>
        </div>
      </div>

      {/* Search & Categories Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search stores by name, groceries, sweets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-teal-500 text-white shadow-teal-glow'
                  : 'bg-white dark:bg-[#1F222B] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340] hover:bg-slate-50 dark:hover:bg-[#282C37]'
              }`}
            >
              {t(cat.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Stores Grid */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-10 h-10 rounded-full border-4 border-teal-500 border-t-transparent animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400 font-semibold">{t('loading')}</p>
        </div>
      ) : filteredShops.length === 0 ? (
        <div className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] p-12 text-center">
          <Store className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No partner stores found</h3>
          <p className="text-xs text-slate-500 mt-1">Try switching categories or clearing search keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredShops.map((shop) => (
            <div
              key={shop.id}
              onClick={() => {
                setSelectedShop(shop);
                setCart({});
              }}
              className="bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] hover:border-teal-500/50 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                {/* Store Badge & Category */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-[#12141A] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340]">
                    {shop.category || 'Retail Store'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      shop.isOpen !== false
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    ● {shop.isOpen !== false ? t('shopOpen') : t('shopClosed')}
                  </span>
                </div>

                {/* Shop Name & Address */}
                <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-teal-500 transition-colors">
                  {shop.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-start gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{shop.address || 'Local Market Area'}</span>
                </p>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-[#2E3340] text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Clock className="w-3.5 h-3.5 text-teal-500" />
                    <span>~{shop.prepTimeMins || 20}m Prep</span>
                  </div>
                  <div className="text-right font-medium text-slate-600 dark:text-slate-300">
                    Min. {FORMAT_RUPEE(shop.minimumOrder || 100)}
                  </div>
                </div>
              </div>

              {/* View Catalog Button */}
              <button
                type="button"
                className="w-full mt-4 bg-slate-100 dark:bg-[#12141A] group-hover:bg-teal-500 group-hover:text-white text-slate-800 dark:text-slate-200 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <span>View Store Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Selected Store Catalog Drawer / Modal */}
      {selectedShop && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#16181F] w-full max-w-3xl rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 dark:border-[#2E3340] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{selectedShop.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                    {selectedShop.category}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedShop.address} • Min. Order: {FORMAT_RUPEE(selectedShop.minimumOrder || 100)}
                </p>
              </div>

              <button
                onClick={() => setSelectedShop(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-[#1F222B] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Catalog Body */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  placeholder="Search products in this store..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="flex-1 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setVegOnly(!vegOnly)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                    vegOnly
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-slate-50 dark:bg-[#12141A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2E3340]'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>{t('vegOnly')}</span>
                </button>
              </div>

              {/* Product List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {(selectedShop.products || [])
                  .filter((p) => {
                    const matchesName = (p.name || '').toLowerCase().includes((catalogSearch || '').toLowerCase());
                    const matchesVeg = !vegOnly || p.isVeg !== false;
                    return matchesName && matchesVeg;
                  })
                  .map((product) => {
                    const cartItem = cart[product.id];
                    const inCartCount = cartItem?.count || 0;

                    return (
                      <div
                        key={product.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            {product.isVeg !== false ? (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                            )}
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                              {product.name}
                            </h4>
                          </div>
                          <div className="text-xs font-black text-teal-600 dark:text-teal-400 mt-1 font-mono">
                            {FORMAT_RUPEE(product.price)}
                          </div>
                        </div>

                        {/* Add / Quantity Control */}
                        <div>
                          {inCartCount === 0 ? (
                            <button
                              onClick={() => addToCart(product)}
                              className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold transition-all shadow-teal-glow flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{t('addToCart')}</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-teal-500 text-white px-2 py-1 rounded-xl">
                              <button
                                onClick={() => removeFromCart(product.id)}
                                className="p-0.5 hover:bg-teal-600 rounded cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-black px-1">{inCartCount}</span>
                              <button
                                onClick={() => addToCart(product)}
                                className="p-0.5 hover:bg-teal-600 rounded cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Modal Bottom Checkout Bar */}
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-slate-200 dark:border-[#2E3340] bg-slate-50 dark:bg-[#12141A] flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {cartItems.reduce((acc, c) => acc + c.count, 0)} {t('itemsCount')} • Total
                  </div>
                  <div className="text-lg font-black text-teal-600 dark:text-teal-400 font-mono">
                    {FORMAT_RUPEE(cartTotal)}
                  </div>
                  {!minOrderMet && (
                    <div className="text-[10px] text-amber-500 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>Add {FORMAT_RUPEE(selectedShop.minimumOrder - cartTotal)} more to meet minimum order</span>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleCheckoutShopOrder}
                  disabled={!minOrderMet || isSubmittingOrder}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white font-bold text-xs shadow-teal-glow transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmittingOrder ? (
                    <span>Placing Order...</span>
                  ) : (
                    <>
                      <span>{t('proceedToCheckout')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default ShopBrowsePage;
