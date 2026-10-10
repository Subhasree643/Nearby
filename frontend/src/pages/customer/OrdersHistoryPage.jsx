import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { FORMAT_RUPEE } from '../../theme/colors';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Package,
  Star,
  MessageSquareWarning,
  Repeat,
  Search,
  Send,
  ChevronDown,
  ChevronUp,
  Store,
  Bike,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';

export const OrdersHistoryPage = () => {
  const navigate = useNavigate();
  const { deliveries, rateDelivery, raiseComplaint, showToast } = useApp();

  const [serverOrders, setServerOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  // Dual Rating Modal state
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [selectedOrderForRating, setSelectedOrderForRating] = useState(null);
  const [agentRating, setAgentRating] = useState(5);
  const [agentReview, setAgentReview] = useState('');
  const [shopRating, setShopRating] = useState(5);
  const [shopReview, setShopReview] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Complaint Modal state
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [selectedOrderForComplaint, setSelectedOrderForComplaint] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('DAMAGED_ITEM');
  const [complaintDesc, setComplaintDesc] = useState('');

  // Fetch real orders from server on mount
  useEffect(() => {
    let isMounted = true;
    api.getMyOrders()
      .then((res) => {
        if (isMounted && res?.success && Array.isArray(res.data)) {
          setServerOrders(res.data);
        }
      })
      .catch((err) => {
        console.warn('Orders fetch notice:', err.message);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Merge server orders and local deliveries, avoiding duplicates by ID
  const allOrders = React.useMemo(() => {
    const map = new Map();
    // Insert local deliveries first
    for (const d of deliveries) {
      map.set(d.id, d);
    }
    // Overlay server orders
    for (const o of serverOrders) {
      const existing = map.get(o.id) || {};
      map.set(o.id, {
        ...existing,
        ...o,
        fare: o.fare || { total: o.totalFare || existing.fare?.total || 80 },
        timestamps: existing.timestamps || { placed: new Date(o.createdAt || Date.now()).toLocaleDateString() }
      });
    }
    return Array.from(map.values()).sort((a, b) => {
      const timeA = new Date(a.createdAt || a.timestamps?.placed || 0).getTime();
      const timeB = new Date(b.createdAt || b.timestamps?.placed || 0).getTime();
      return timeB - timeA;
    });
  }, [deliveries, serverOrders]);

  const filteredDeliveries = allOrders.filter((d) => {
    if (activeTab === 'ACTIVE' && (d.status === 'DELIVERED' || d.status === 'CANCELLED')) return false;
    if (activeTab === 'DELIVERED' && d.status !== 'DELIVERED') return false;
    if (activeTab === 'CANCELLED' && d.status !== 'CANCELLED') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const desc = (d.itemDescription || '').toLowerCase();
      const dropArea = (d.dropAddress?.area || '').toLowerCase();
      const pickupArea = (d.pickupAddress?.area || '').toLowerCase();
      const orderId = (d.id || '').toLowerCase();
      return orderId.includes(q) || desc.includes(q) || dropArea.includes(q) || pickupArea.includes(q);
    }
    return true;
  });

  const handleOpenRating = (order) => {
    setSelectedOrderForRating(order);
    setAgentRating(order.agentRating || 5);
    setAgentReview(order.agentReview || '');
    setShopRating(order.shopRating || 5);
    setShopReview(order.shopReview || '');
    setRatingModalOpen(true);
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!selectedOrderForRating) return;

    setIsSubmittingRating(true);
    const orderId = selectedOrderForRating.id;

    try {
      const payload = {
        agentRating: Number(agentRating),
        agentReview: agentReview.trim(),
        rating: Number(agentRating),
        review: agentReview.trim()
      };

      if (selectedOrderForRating.shopId) {
        payload.shopRating = Number(shopRating);
        payload.shopReview = shopReview.trim();
      }

      const res = await api.rateOrder(orderId, payload);
      if (res?.success) {
        if (showToast) {
          showToast('success', 'Your rating and review have been recorded on the server!', 'Feedback Saved ✓');
        }
        // Update local order cache
        setServerOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, isRated: true, customerRating: agentRating, ...payload } : o))
        );
        rateDelivery(orderId, agentRating, agentReview);
        setRatingModalOpen(false);
      } else {
        if (showToast) {
          showToast('error', res?.message || 'Failed to submit rating.');
        }
      }
    } catch (err) {
      if (showToast) {
        showToast('error', 'Error submitting rating: ' + err.message);
      }
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const handleOpenComplaint = (orderId) => {
    setSelectedOrderForComplaint(orderId);
    setComplaintCategory('DAMAGED_ITEM');
    setComplaintDesc('');
    setComplaintModalOpen(true);
  };

  const handleSubmitComplaint = (e) => {
    e.preventDefault();
    raiseComplaint({
      orderId: selectedOrderForComplaint,
      category: complaintCategory,
      description: complaintDesc,
      severity: 'MEDIUM'
    });
    setComplaintModalOpen(false);
  };

  /**
   * Reorder Handler:
   * Rebuilds the cart from past order (current prices and stock, skipping unavailable items) and goes to checkout.
   */
  const handleReorder = async (order) => {
    // 1. Shop Order Reorder: Fetch latest catalog and check stock & prices
    if (order.shopId && Array.isArray(order.items) && order.items.length > 0) {
      try {
        if (showToast) {
          showToast('info', 'Checking current merchant stock and live prices...', 'Reordering');
        }

        const shopRes = await api.getShopById(order.shopId);
        if (!shopRes?.success || !shopRes.data) {
          if (showToast) {
            showToast('error', 'Unable to retrieve current merchant inventory.');
          }
          return;
        }

        const shop = shopRes.data;
        if (shop.isOnline === false || shop.isOpen === false) {
          if (showToast) {
            showToast('error', `${shop.name || 'This merchant'} is currently closed. Please reorder during store hours.`);
          }
          return;
        }

        const liveProducts = shop.products || [];
        const rebuiltItems = [];
        const skippedItems = [];

        for (const item of order.items) {
          const liveProduct = liveProducts.find(
            (p) => p.id === item.id || (p.name && item.name && p.name.toLowerCase() === item.name.toLowerCase())
          );

          if (
            liveProduct &&
            liveProduct.isAvailable !== false &&
            (liveProduct.stock === undefined || liveProduct.stock === null || liveProduct.stock > 0)
          ) {
            const requestedQty = item.quantity || 1;
            const availableQty =
              liveProduct.stock !== undefined && liveProduct.stock !== null
                ? Math.min(requestedQty, liveProduct.stock)
                : requestedQty;

            rebuiltItems.push({
              id: liveProduct.id || item.id,
              name: liveProduct.name,
              price: liveProduct.price, // ADOPT CURRENT PRICE
              quantity: availableQty,
              category: liveProduct.category
            });
          } else {
            skippedItems.push(item.name);
          }
        }

        if (rebuiltItems.length === 0) {
          if (showToast) {
            showToast('error', 'None of the items from this past order are currently available in the shop.', 'Out of Stock');
          }
          return;
        }

        if (skippedItems.length > 0 && showToast) {
          showToast('warning', `Unavailable items skipped: ${skippedItems.join(', ')}`, 'Inventory Adjusted');
        }

        const itemsTotal = rebuiltItems.reduce((acc, it) => acc + it.price * it.quantity, 0);

        if (shop.minimumOrder && itemsTotal < shop.minimumOrder) {
          if (showToast) {
            showToast(
              'error',
              `Minimum order for ${shop.name} is ${FORMAT_RUPEE(shop.minimumOrder)}. Available items sum to ${FORMAT_RUPEE(itemsTotal)}.`
            );
          }
          return;
        }

        const bookingPayload = {
          sourceType: 'MERCHANT_ORDER',
          shopId: shop.id,
          shopName: shop.name,
          pickupAddress: order.pickupAddress || {
            street: shop.address || 'Shop Location',
            area: shop.area || 'Merchant Locality',
            city: shop.city || '',
            contactName: shop.name,
            contactPhone: shop.phone || ''
          },
          dropAddress: order.dropAddress,
          itemDescription: `Reorder from ${shop.name}: ${rebuiltItems.map((i) => `${i.name} (x${i.quantity})`).join(', ')}`,
          items: rebuiltItems,
          isPriority: order.isPriority || false,
          fare: {
            base: 40,
            distance: order.fare?.distance || 30,
            platformFee: 5,
            priorityFee: order.isPriority ? 20 : 0,
            itemsTotal: itemsTotal,
            total: itemsTotal + (order.fare?.distance || 30) + 40 + 5
          }
        };

        if (showToast) {
          showToast('success', `Rebuilt cart with ${rebuiltItems.length} available items!`, 'Reorder Ready ✓');
        }
        navigate('/customer/checkout', { state: { bookingPayload } });
      } catch (err) {
        console.error('Error rebuilding shop reorder:', err);
        if (showToast) {
          showToast('error', 'Failed to rebuild reorder: ' + err.message);
        }
      }
    } else {
      // 2. Direct Parcel Courier Reorder
      const bookingPayload = {
        sourceType: 'CUSTOMER_PARCEL',
        direction: order.direction || 'SEND',
        timing: 'NOW',
        assignmentMode: 'AUTO_BROADCAST',
        pickupAddress: order.pickupAddress,
        dropAddress: order.dropAddress,
        itemDescription: order.itemDescription || 'Reordered Parcel Delivery',
        isPriority: order.isPriority || false,
        fare: order.fare || {
          base: 40,
          distance: 35,
          platformFee: 5,
          priorityFee: order.isPriority ? 20 : 0,
          total: order.totalFare || order.fare?.total || 80
        }
      };

      if (showToast) {
        showToast('success', `Rebuilt parcel booking from Order #${order.id}!`, 'Reorder Ready ✓');
      }
      navigate('/customer/checkout', { state: { bookingPayload } });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Orders & Delivery History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track past dispatches, submit merchant and rider feedback, or reorder with 1-click.
          </p>
        </div>

        <button
          onClick={() => navigate('/customer/send')}
          className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold px-5 py-2.5 rounded-xl shadow-cyan-glow text-xs transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" /> Send New Parcel
        </button>
      </div>

      {/* Controls: Search & Tabs */}
      <div className="bg-white dark:bg-[#1F222B] p-4 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 transition-colors">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340] w-full md:w-auto overflow-x-auto text-xs font-bold">
          {['ALL', 'ACTIVE', 'DELIVERED', 'CANCELLED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl transition-all capitalize whitespace-nowrap cursor-pointer ${
                activeTab === tab
                  ? 'bg-cyan-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.toLowerCase()} (
              {
                tab === 'ALL'
                  ? allOrders.length
                  : allOrders.filter((d) =>
                      tab === 'ACTIVE'
                        ? !['DELIVERED', 'CANCELLED'].includes(d.status)
                        : d.status === tab
                    ).length
              }
              )
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, item, area..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredDeliveries.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340]">
            <Package className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-40" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No orders found</h4>
            <p className="text-xs text-slate-400 mt-1">There are no orders matching your current filter.</p>
          </div>
        ) : (
          filteredDeliveries.map((order) => {
            const isExpanded = expandedId === order.id;
            const fareTotal = order.fare?.total ?? order.totalFare ?? 0;
            const isAlreadyRated = Boolean(order.isRated || order.customerRating);

            return (
              <div
                key={order.id}
                className="bg-white dark:bg-[#1F222B] rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm overflow-hidden transition-all duration-200"
              >
                <div
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                  className="p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#181B22] flex flex-col md:flex-row md:items-center justify-between gap-4 select-none transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                      {order.shopId ? <Store className="w-6 h-6" /> : <Package className="w-6 h-6" />}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base text-slate-900 dark:text-white">
                          {order.itemDescription || 'Delivery Package'}
                        </span>
                        <StatusBadge status={order.status} size="sm" />
                        {order.shopId && (
                          <span className="text-[10px] font-bold bg-teal-500/15 text-teal-600 dark:text-teal-400 px-2 py-0.5 rounded-full border border-teal-500/30">
                            Merchant Order
                          </span>
                        )}
                        {order.direction === 'RECEIVE' && (
                          <span className="text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30">
                            Return Pickup
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>
                          ID: <strong className="font-mono text-cyan-600 dark:text-cyan-400">#{order.id}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          {order.pickupAddress?.area || 'Origin'} ➔ {order.dropAddress?.area || 'Destination'}
                        </span>
                        <span>•</span>
                        <span>
                          {order.timestamps?.placed ||
                            (order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Recent')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 shrink-0 pl-16 md:pl-0">
                    <div className="text-right">
                      <div className="text-base font-bold text-slate-900 dark:text-white font-mono">
                        {FORMAT_RUPEE(fareTotal)}
                      </div>
                      <div className="text-[11px] text-slate-400 uppercase font-semibold">
                        {order.paymentMethod || 'COD'}
                      </div>
                    </div>

                    <div className="text-slate-400 hover:text-cyan-500 p-1 rounded-full">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Card Details */}
                {isExpanded && (
                  <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-[#2E3340] bg-slate-50/50 dark:bg-[#12141A]/50 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 bg-white dark:bg-[#1F222B] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                        <div className="font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                          Pickup Details
                        </div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {order.pickupAddress?.street || 'Pickup Street'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {order.pickupAddress?.area}, {order.pickupAddress?.city}
                        </div>
                        <div className="text-slate-400 mt-1">
                          {order.pickupAddress?.contactName}
                        </div>
                      </div>

                      <div className="p-4 bg-white dark:bg-[#1F222B] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                        <div className="font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                          Drop Details
                        </div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {order.dropAddress?.street || 'Drop Street'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {order.dropAddress?.area}, {order.dropAddress?.city}
                        </div>
                        <div className="text-slate-400 mt-1">
                          {order.dropAddress?.contactName}
                        </div>
                      </div>
                    </div>

                    {/* Order Items (if merchant order) */}
                    {Array.isArray(order.items) && order.items.length > 0 && (
                      <div className="p-4 bg-white dark:bg-[#1F222B] rounded-2xl border border-slate-200 dark:border-[#2E3340] text-xs">
                        <div className="font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                          Purchased Items ({order.items.length})
                        </div>
                        <div className="space-y-1.5 divide-y divide-slate-100 dark:divide-[#2E3340]">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="pt-1.5 first:pt-0 flex justify-between items-center text-slate-800 dark:text-slate-200">
                              <span>
                                {item.name} <span className="text-slate-400 font-mono text-[11px]">x{item.quantity}</span>
                              </span>
                              <span className="font-mono font-bold">
                                {FORMAT_RUPEE(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Rating Display */}
                    {isAlreadyRated ? (
                      <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">Partner Rating:</span>
                            <div className="flex text-amber-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${
                                    i < (order.agentRating || order.customerRating || 5)
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              ))}
                            </div>
                            {order.agentReview && (
                              <span className="text-slate-600 dark:text-slate-300 italic">
                                "{order.agentReview}"
                              </span>
                            )}
                          </div>

                          {order.shopRating && (
                            <div className="flex items-center gap-2">
                              <span className="text-teal-600 dark:text-teal-400 font-bold">Shop Rating:</span>
                              <div className="flex text-amber-400">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${
                                      i < order.shopRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Feedback Submitted ✓
                        </span>
                      </div>
                    ) : null}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                      {order.status === 'DELIVERED' && !isAlreadyRated && (
                        <button
                          onClick={() => handleOpenRating(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 text-amber-500" /> Rate Experience
                        </button>
                      )}

                      <button
                        onClick={() => handleOpenComplaint(order.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5 text-rose-500" /> Raise Complaint
                      </button>

                      <button
                        onClick={() => handleReorder(order)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold shadow-cyan-glow transition-all cursor-pointer"
                      >
                        <Repeat className="w-3.5 h-3.5" /> Reorder
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Dual Rating (Shop + Agent) */}
      <Modal
        isOpen={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        title="Rate Experience"
        subtitle={`Order #${selectedOrderForRating?.id}`}
      >
        <form onSubmit={handleSubmitRating} className="space-y-5">
          {/* Section A: Delivery Partner Rating */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <Bike className="w-4 h-4 text-cyan-500" />
              <span>Delivery Partner Experience</span>
            </div>
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setAgentRating(star)}
                  className="p-1 hover:scale-110 transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= agentRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={agentReview}
              onChange={(e) => setAgentReview(e.target.value)}
              placeholder="e.g. Prompt delivery, respectful and verified OTP."
              className="w-full px-3 py-2 bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Section B: Shop Rating (if merchant order) */}
          {selectedOrderForRating?.shopId && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Store className="w-4 h-4 text-teal-500" />
                <span>Shop / Product Quality</span>
              </div>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setShopRating(star)}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= shopRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={shopReview}
                onChange={(e) => setShopReview(e.target.value)}
                placeholder="e.g. Fresh items, securely packed without leakage."
                className="w-full px-3 py-2 bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmittingRating}
            className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-cyan-glow text-xs cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmittingRating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>Submit Feedback</span>
          </button>
        </form>
      </Modal>

      {/* Modal 2: Raise a Complaint */}
      <Modal
        isOpen={complaintModalOpen}
        onClose={() => setComplaintModalOpen(false)}
        title="Raise a Support Complaint"
        subtitle={`Order #${selectedOrderForComplaint}`}
      >
        <form onSubmit={handleSubmitComplaint} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Issue Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={complaintCategory}
              onChange={(e) => setComplaintCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="DAMAGED_ITEM">Item was Damaged / Leaking in Transit</option>
              <option value="DELAYED_DELIVERY">Extreme Delivery Delay</option>
              <option value="RUDE_BEHAVIOR">Rider Misbehavior / Unprofessional</option>
              <option value="INCORRECT_CHARGES">Incorrect COD / Fare Charged</option>
              <option value="OTHER">Other Issues</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Explain What Happened <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={complaintDesc}
              onChange={(e) => setComplaintDesc(e.target.value)}
              placeholder="Please describe the issue in detail so our ops team can investigate..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-rose-500"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl shadow-md text-xs cursor-pointer"
          >
            Submit Complaint Ticket
          </button>
        </form>
      </Modal>
    </div>
  );
};
