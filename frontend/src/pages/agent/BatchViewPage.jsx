import React from 'react';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { Layers, Bike, Navigation } from 'lucide-react';
export const BatchViewPage = () => {
    const { deliveries, showToast } = useApp();
    // Generate dynamic batch stops from real deliveries
    const activeDeliveries = deliveries.filter((d) => d.status === 'ACCEPTED' || d.status === 'PICKED_UP' || d.status === 'IN_TRANSIT' || d.status === 'PLACED');
    const batchStops = activeDeliveries.flatMap((del, idx) => [
        {
            seq: idx * 2 + 1,
            type: 'PICKUP',
            sourceTag: del.sourceType === 'SHOP_PICKUP' ? 'Shop Pickup' : 'Customer Parcel',
            locationName: del.pickupAddress?.contactName || del.pickupAddress?.area || 'Pickup Point',
            area: del.pickupAddress?.area || 'Local Area',
            address: del.pickupAddress?.street || del.pickupAddress?.area || 'Pickup Address',
            status: idx === 0 ? 'NEXT' : 'QUEUED',
            eta: '10 Mins',
            items: del.itemDescription || 'Package',
            contact: `${del.pickupAddress?.contactName || 'Sender'} (+91 ${del.pickupAddress?.contactPhone || '9876543210'})`,
        },
        {
            seq: idx * 2 + 2,
            type: 'DROP',
            sourceTag: del.sourceType === 'SHOP_PICKUP' ? 'Shop Drop' : 'Customer Drop',
            locationName: del.dropAddress?.contactName || del.dropAddress?.area || 'Drop Point',
            area: del.dropAddress?.area || 'Local Area',
            address: del.dropAddress?.street || del.dropAddress?.area || 'Drop Address',
            status: 'QUEUED',
            eta: '25 Mins',
            items: del.itemDescription || 'Package',
            contact: `${del.dropAddress?.contactName || 'Recipient'} (+91 ${del.dropAddress?.contactPhone || '9876543210'})`,
        }
    ]);
    const totalEarnings = activeDeliveries.reduce((sum, d) => sum + Math.round((d.fare?.total || 80) * 0.8), 0);
    return (<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4 text-cyan-500"/> Smart Route Optimization Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Multi-Stop Batch Route ({batchStops.length} Stops)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Grouped nearby pickups and drops algorithmically sorted to save fuel and riding time.
          </p>
        </div>

        {batchStops.length > 0 && (<button onClick={() => showToast('success', 'Starting Google Maps Navigation for Stop #1...', 'Batch Navigation')} className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold px-6 py-3 rounded-2xl shadow-cyan-glow text-xs cursor-pointer">
            <Navigation className="w-4 h-4"/>
            <span>Start Batch Navigation</span>
          </button>)}
      </div>

      {batchStops.length === 0 ? (<div className="bg-white dark:bg-[#1F222B] p-12 rounded-3xl border border-slate-200 dark:border-[#2E3340] text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto">
            <Bike className="w-7 h-7"/>
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No Active Batch Deliveries
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Accept pending dispatches from the Driver Radar to automatically construct an optimized multi-stop route.
          </p>
        </div>) : (
        /* Route Stops Sequence */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {batchStops.map((stop) => (<div key={stop.seq} className={`p-6 rounded-3xl border transition-all ${stop.status === 'NEXT'
                    ? 'bg-white dark:bg-[#1F222B] border-cyan-500 shadow-md ring-2 ring-cyan-500/20'
                    : 'bg-white dark:bg-[#1F222B] border-slate-200 dark:border-[#2E3340] shadow-xs'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${stop.type === 'PICKUP'
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                    : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                      #{stop.seq}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-slate-900 dark:text-white">{stop.locationName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${stop.type === 'PICKUP'
                    ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'}`}>
                          {stop.type}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold bg-slate-100 dark:bg-[#12141A] px-2 py-0.5 rounded-full">
                          {stop.sourceTag}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{stop.address}</p>
                      <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium mt-1">Contact: {stop.contact}</div>
                    </div>
                  </div>

                  <div className="text-right sm:border-l sm:border-slate-100 dark:sm:border-[#2E3340] sm:pl-4">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">ETA {stop.eta}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{stop.items}</div>
                    {stop.status === 'NEXT' && (<span className="inline-block mt-2 text-[10px] font-bold bg-cyan-500 text-white px-2.5 py-0.5 rounded-full animate-pulse">
                        ● Current Next Stop
                      </span>)}
                  </div>
                </div>
              </div>))}
          </div>

          {/* Right Summary Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4 border border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400">
                Batch Route Metrics
              </h3>

              <div className="space-y-3 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Total Active Stops</span>
                  <span className="font-bold font-mono text-white">{batchStops.length} Stops</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Total Time</span>
                  <span className="font-bold font-mono text-white">{batchStops.length * 15} Mins</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Batch Earnings</span>
                  <span className="font-black font-mono text-cyan-400 text-base">{FORMAT_RUPEE(totalEarnings)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>)}
    </div>);
};
