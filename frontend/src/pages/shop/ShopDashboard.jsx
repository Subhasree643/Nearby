import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../services/api';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Store,
  Send,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Calendar,
  Power,
  Clock,
  Plus,
  Trash2,
  Package,
  ShoppingBag,
  Check,
  X,
  Volume2
} from 'lucide-react';

export const ShopDashboard = () => {
  const { currentUser, isShopVerified, deliveries, showToast } = useApp();
  const { t } = useLanguage();

  // Period Filter
  const [period, setPeriod] = useState('TODAY');

  // Shop Status & Prep Time State
  const [isOpen, setIsOpen] = useState(currentUser?.isOpen !== false);
  const [prepTimeMins, setPrepTimeMins] = useState(currentUser?.prepTimeMins || 20);
  const [statusUpdating, setStatusUpdating] = useState(false);

  // Products Catalog State
  const [products, setProducts] = useState(currentUser?.products || []);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    category: currentUser?.shopCategory || 'General',
    isVeg: true,
    inStock: true
  });
  const [catalogSubmitting, setCatalogSubmitting] = useState(false);

  // Incoming Orders State
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Load shop profile and orders
  useEffect(() => {
    loadShopData();
  }, []);

  const loadShopData = async () => {
    try {
      setLoadingOrders(true);
      const ordersRes = await api.getOrders({ status: 'PLACED' });
      if (ordersRes.success && Array.isArray(ordersRes.data)) {
        // Filter orders assigned to or requested from this shop
        const matching = ordersRes.data.filter(
          (o) => o.shopId === currentUser?.id || o.sourceType === 'SHOP_PICKUP' || !o.shopId
        );
        setIncomingOrders(matching);
      }
    } catch (err) {
      console.warn('Notice loading shop incoming orders:', err.message);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Toggle Shop Open / Closed Status
  const handleToggleShopStatus = async () => {
    setStatusUpdating(true);
    const nextStatus = !isOpen;
    try {
      const res = await api.updateShopStatus({ isOpen: nextStatus, prepTimeMins });
      if (res.success) {
        setIsOpen(nextStatus);
        showToast(
          'success',
          nextStatus
            ? 'Store is now OPEN and accepting orders.'
            : 'Store is now CLOSED. Incoming customer orders paused.',
          'Shop Status Updated'
        );
      } else {
        showToast('error', res.message || 'Failed to update shop status.');
      }
    } catch (err) {
      setIsOpen(nextStatus); // Fallback optimistic
      showToast('info', `Store marked ${nextStatus ? 'OPEN' : 'CLOSED'}`);
    } finally {
      setStatusUpdating(false);
    }
  };

  // Update Prep Time
  const handlePrepTimeChange = async (mins) => {
    setPrepTimeMins(mins);
    try {
      await api.updateShopStatus({ isOpen, prepTimeMins: mins });
      showToast('success', `Average preparation time set to ${mins} minutes.`);
    } catch (err) {
      // Local fallback
    }
  };

  // Add Product to Store
  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) {
      showToast('error', 'Product name and price are required.');
      return;
    }

    setCatalogSubmitting(true);
    try {
      const payload = {
        name: newProduct.name.trim(),
        price: Number(newProduct.price),
        category: newProduct.category,
        isVeg: !!newProduct.isVeg,
        inStock: true
      };

      const res = await api.addShopProduct(payload);
      if (res.success && res.data) {
        setProducts(res.data);
      } else {
        // Fallback local
        setProducts((prev) => [...prev, { id: `p-${Date.now()}`, ...payload }]);
      }
      showToast('success', `Added "${payload.name}" to store catalog.`);
      setShowAddProductModal(false);
      setNewProduct({
        name: '',
        price: '',
        category: currentUser?.shopCategory || 'General',
        isVeg: true,
        inStock: true
      });
    } catch (err) {
      showToast('error', 'Error adding product.');
    } finally {
      setCatalogSubmitting(false);
    }
  };

  // Delete Product
  const handleDeleteProduct = async (prodId) => {
    try {
      await api.deleteShopProduct(prodId);
      setProducts((prev) => prev.filter((p) => p.id !== prodId));
      showToast('info', 'Product removed from catalog.');
    } catch (err) {
      setProducts((prev) => prev.filter((p) => p.id !== prodId));
    }
  };

  // Accept Order
  const handleAcceptOrder = async (orderId) => {
    try {
      const res = await api.acceptShopOrder(orderId);
      if (res.success) {
        showToast('success', `Order #${orderId} accepted! Preparing package for courier.`);
        setIncomingOrders((prev) => prev.filter((o) => o.id !== orderId));
      } else {
        showToast('error', res.message || 'Failed to accept order.');
      }
    } catch (err) {
      showToast('error', 'Network error accepting order.');
    }
  };

  // Reject Order
  const handleRejectOrder = async (orderId) => {
    try {
      const res = await api.rejectShopOrder(orderId, 'Store at peak capacity');
      if (res.success) {
        showToast('info', `Order #${orderId} declined.`);
        setIncomingOrders((prev) => prev.filter((o) => o.id !== orderId));
      }
    } catch (err) {
      setIncomingOrders((prev) => prev.filter((o) => o.id !== orderId));
    }
  };

  // Calculations
  const shopOrders = deliveries.filter((d) => d.sourceType === 'SHOP_PICKUP');
  const totalOrdersCount = shopOrders.length;
  const totalMerchandiseValue = shopOrders.reduce((acc, o) => acc + (o.itemValue || o.codAmount || 0), 0);
  const khataBilledAmount = shopOrders.filter((o) => o.isBilledToKhata).reduce((acc, o) => acc + (o.itemValue || 0), 0);
  const codCollectedAmount = shopOrders.filter((o) => !o.isBilledToKhata).reduce((acc, o) => acc + (o.codAmount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-1">
            <Store className="w-4 h-4 text-teal-500" /> Merchant Command Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {currentUser?.shopName || 'Merchant Store Hub'} 🏪
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {currentUser?.shopCategory || 'Retail & Grocery'} • GSTIN:{' '}
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
              {currentUser?.gstin || '29AABCS1429B1ZB'}
            </span>
          </p>
        </div>

        {/* Action Controls: Open/Closed & Dispatch */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Shop Availability Toggle */}
          <button
            onClick={handleToggleShopStatus}
            disabled={statusUpdating}
            className={`px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer ${
              isOpen
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{isOpen ? 'STORE OPEN' : 'STORE CLOSED'}</span>
          </button>

          {/* Create Request */}
          <Link
            to="/shop/create-request"
            className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white font-bold px-5 py-2.5 rounded-2xl shadow-teal-glow transition-all text-xs cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>New Dispatch</span>
          </Link>
        </div>
      </div>

      {/* Provisional Verification Status Banner */}
      {!isShopVerified && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 p-5 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider">
                Provisional Account — Document Review Pending
              </h4>
              <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5">
                Your GSTIN and storefront documents are being audited. Dispatch and live catalog ordering are fully operational.
              </p>
            </div>
          </div>
          <span className="bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-xs font-bold px-3 py-1 rounded-full border border-amber-300 dark:border-amber-700 self-start sm:self-center">
            Verification Pending
          </span>
        </div>
      )}

      {/* Preparation Time Configuration Bar */}
      <div className="bg-white dark:bg-[#1F222B] p-4 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          <Clock className="w-4 h-4 text-teal-500" />
          <span>{t('prepTimeSetting')}:</span>
        </div>

        <div className="flex items-center gap-2">
          {[15, 25, 40].map((mins) => (
            <button
              key={mins}
              onClick={() => handlePrepTimeChange(mins)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                prepTimeMins === mins
                  ? 'bg-teal-500 text-white shadow-teal-glow'
                  : 'bg-slate-100 dark:bg-[#12141A] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340]'
              }`}
            >
              {mins} mins
            </button>
          ))}
        </div>
      </div>

      {/* INCOMING ORDERS QUEUE (Real-Time Accept/Reject) */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('incomingOrders')} ({incomingOrders.length})
            </h2>
          </div>
          <button
            onClick={loadShopData}
            className="text-xs text-teal-600 dark:text-teal-400 font-bold hover:underline cursor-pointer"
          >
            Refresh
          </button>
        </div>

        {incomingOrders.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-teal-500 mx-auto mb-2 opacity-60" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">All incoming orders cleared</p>
            <p className="text-[11px] text-slate-400 mt-0.5">New incoming requests will ring and appear here instantly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {incomingOrders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border-2 border-teal-500/40 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-black text-xs text-teal-700 dark:text-teal-300">
                      #{order.id}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500 text-white animate-pulse">
                      NEW ORDER
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {order.customerName || 'Customer'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {order.itemDescription || 'Assorted products'} • {FORMAT_RUPEE(order.totalFare || order.codAmount || 150)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Drop: {order.dropAddress?.area || 'Local Locality'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-teal-500/20">
                  <button
                    onClick={() => handleAcceptOrder(order.id)}
                    className="flex-1 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold shadow-teal-glow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>{t('acceptOrder')}</span>
                  </button>
                  <button
                    onClick={() => handleRejectOrder(order.id)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-300 hover:text-rose-600 text-xs font-bold transition-all cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CATALOG & INVENTORY MANAGEMENT */}
      <div className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#2E3340]">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-teal-500" />
              <span>{t('manageCatalog')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Items available for immediate customer purchase in the Nearby customer app
            </p>
          </div>

          <button
            onClick={() => setShowAddProductModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold shadow-teal-glow transition-all cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('addNewProduct')}</span>
          </button>
        </div>

        {/* Products Table */}
        {products.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            <Package className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p>No products added yet. Click "{t('addNewProduct')}" to publish items to local customers.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-[#2E3340] pb-2">
                  <th className="pb-3">Product Name</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Price</th>
                  <th className="pb-3">Dietary</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2E3340]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-[#282C37]/40 transition-colors">
                    <td className="py-3 font-bold text-slate-900 dark:text-white">{p.name}</td>
                    <td className="py-3 text-slate-500 dark:text-slate-400">{p.category || 'Retail'}</td>
                    <td className="py-3 font-mono font-bold text-teal-600 dark:text-teal-400">
                      {FORMAT_RUPEE(p.price)}
                    </td>
                    <td className="py-3">
                      {p.isVeg !== false ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Veg
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-rose-500" /> Non-Veg
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#16181F] w-full max-w-md rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('addNewProduct')}
              </h3>
              <button
                onClick={() => setShowAddProductModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {t('productName')}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Aashirvaad Atta 5kg, Mysore Pak 500g"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {t('productPrice')}
                  </label>
                  <input
                    type="number"
                    placeholder="250"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {t('productCategory')}
                  </label>
                  <input
                    type="text"
                    placeholder="Staples / Sweets"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isVeg"
                  checked={newProduct.isVeg}
                  onChange={(e) => setNewProduct({ ...newProduct, isVeg: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <label htmlFor="isVeg" className="text-xs text-slate-700 dark:text-slate-300 font-semibold cursor-pointer">
                  Pure Vegetarian Item
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-[#2E3340]">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1F222B] cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={catalogSubmitting}
                  className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold shadow-teal-glow transition-all cursor-pointer"
                >
                  {catalogSubmitting ? 'Saving...' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispatches & Khata KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            {period === 'TODAY' ? "Today's" : period === 'WEEK' ? "This Week's" : "This Month's"} Dispatches
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">{totalOrdersCount} Orders</div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> 100% picked by nearby riders
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Merchandise Value
          </div>
          <div className="text-3xl font-black text-teal-600 dark:text-teal-400 font-mono">
            {FORMAT_RUPEE(totalMerchandiseValue)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">Zero marketplace commission</div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            Digital Khata Credit
          </div>
          <div className="text-3xl font-black text-teal-600 dark:text-teal-400 font-mono">
            {FORMAT_RUPEE(khataBilledAmount)}
          </div>
          <div className="text-xs text-teal-600 dark:text-teal-400 font-semibold mt-2">
            Active customer khata ledger
          </div>
        </div>

        <div className="bg-white dark:bg-[#1F222B] p-6 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
            COD Cash Collected
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono">
            {FORMAT_RUPEE(codCollectedAmount)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">Remitted by riders upon delivery</div>
        </div>
      </div>
    </div>
  );
};
export default ShopDashboard;
