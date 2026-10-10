import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import { HeartHandshake, Store, Plus, Trash2 } from 'lucide-react';
export const PreferredShopsPage = () => {
    const { showToast, registeredUsers } = useApp();
    const [shops, setShops] = useState([]);
    const [addModalOpen, setAddModalOpen] = useState(false);
    const registeredMerchantShops = registeredUsers
        ? Object.values(registeredUsers)
            .filter((u) => u.role === 'shop' || u.shopName)
            .map((u) => ({
            id: u.id,
            name: u.shopName || u.fullName || 'Merchant Store',
            category: u.shopCategory || 'Groceries & Essentials',
            area: u.shopAddress ? u.shopAddress.split(',')[0] : 'Local Area',
            distance: '1.2 km',
            avgDispatchesDay: 0,
            commissionRate: '₹40/drop + ₹10/km',
            rating: 5.0,
        }))
        : [];
    const handleRemoveShop = (id, name) => {
        setShops(shops.filter((s) => s.id !== id));
        showToast('info', `Removed ${name} from preferred merchants.`);
    };
    const handleAddShop = (newShop) => {
        if (!shops.some(s => s.id === newShop.id)) {
            setShops([...shops, newShop]);
            setAddModalOpen(false);
            showToast('success', `Added ${newShop.name} to preferred merchants!`);
        }
        else {
            showToast('info', `${newShop.name} is already in your preferred list.`);
        }
    };
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1">
            <HeartHandshake className="w-4 h-4 text-amber-500"/> Merchant Partnership Program
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Preferred Shops & Partner Stores
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Marking shops as preferred guarantees you first priority for all their incoming WhatsApp & phone dispatch requests.
          </p>
        </div>

        <button onClick={() => setAddModalOpen(true)} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-3 rounded-2xl shadow-md text-xs cursor-pointer">
          <Plus className="w-4 h-4"/> Add Preferred Shop
        </button>
      </div>

      {/* Preferred Shops Grid or Empty State */}
      {shops.length === 0 ? (<div className="bg-white dark:bg-[#1F222B] rounded-3xl p-12 text-center border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center mx-auto">
            <Store className="w-7 h-7"/>
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Preferred Shops Added Yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click "Add Preferred Shop" above to bookmark partner merchant stores in your area and receive instant dispatch alerts.
          </p>
        </div>) : (<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {shops.map((shop) => (<div key={shop.id} className="bg-white dark:bg-[#1F222B] rounded-3xl p-6 border border-slate-200 dark:border-[#2E3340] shadow-sm hover:shadow-md transition-all space-y-4 relative group">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center font-bold text-lg shrink-0">
                    <Store className="w-6 h-6"/>
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{shop.name}</h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <span>{shop.category}</span>
                      <span>•</span>
                      <span>{shop.area} ({shop.distance})</span>
                    </div>
                  </div>
                </div>

                <button onClick={() => handleRemoveShop(shop.id, shop.name)} className="text-slate-400 hover:text-rose-600 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#282C37] transition-colors cursor-pointer" title="Remove from preferred">
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-slate-400 text-[11px] font-bold uppercase">Daily Dispatches</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">{shop.avgDispatchesDay} Orders/day</div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340]">
                  <div className="text-slate-400 text-[11px] font-bold uppercase">Merchant Rating</div>
                  <div className="font-bold text-amber-600 dark:text-amber-400 text-sm mt-0.5 flex items-center gap-1">
                    ★ {shop.rating} Verified Store
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-[#2E3340] flex items-center justify-between text-xs">
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 px-2.5 py-1 rounded-full">
                  {shop.commissionRate}
                </span>
                <span className="text-slate-400 text-[11px]">Priority Dispatch Active ✓</span>
              </div>
            </div>))}
        </div>)}

      {/* Add Shop Modal */}
      <Modal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add Partner Shop to Preferred List">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Select a verified local shop in your patrol zone to receive instant dispatch pings:
          </p>

          <div className="space-y-3">
            {registeredMerchantShops.length === 0 ? (<div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#12141A] rounded-2xl border border-slate-200 dark:border-[#2E3340]">
                No registered merchant stores found in your zone yet. Registered merchant accounts will appear here automatically.
              </div>) : (registeredMerchantShops.map((cand) => (<div key={cand.id} className="p-3.5 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-amber-500 dark:hover:border-amber-500 bg-slate-50 dark:bg-[#12141A] flex items-center justify-between gap-3 transition-colors">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white">{cand.name}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{cand.category} • {cand.area}</p>
                  </div>
                  <button type="button" onClick={() => handleAddShop(cand)} className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs cursor-pointer">
                    Add +
                  </button>
                </div>)))}
          </div>
        </div>
      </Modal>
    </div>);
};
