import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { Plus, Trash2, Bike, Sparkles, ArrowRight, CheckCircle2, VolumeX } from 'lucide-react';
export const ErrandChainPage = () => {
    const navigate = useNavigate();
    const { currentUser, createDelivery, showToast } = useApp();
    const [stops, setStops] = useState([
        {
            name: 'Sri Lakshmi Kirana',
            area: 'Indiranagar 100ft Rd',
            task: 'Collect 5kg groceries pack and monthly butter order',
            type: 'PICKUP'
        },
        {
            name: 'Apollo Pharmacy',
            area: 'HAL 2nd Stage',
            task: 'Collect prescription medicines for parents (Paid via UPI)',
            type: 'MID_STOP'
        },
        {
            name: 'Home Residency',
            area: 'Koramangala 4th Block',
            task: 'Deliver all collected items directly to doorstep',
            type: 'DROP'
        }
    ]);
    const [isStealthMode, setIsStealthMode] = useState(false);
    const [loading, setLoading] = useState(false);
    const addStop = () => {
        const newStop = {
            name: '',
            area: '',
            task: '',
            type: 'MID_STOP'
        };
        // Insert before the last drop stop
        const newStops = [...stops];
        newStops.splice(newStops.length - 1, 0, newStop);
        setStops(newStops);
    };
    const removeStop = (index) => {
        if (stops.length <= 2) {
            showToast('error', 'An errand route requires at least 1 pickup and 1 drop stop.');
            return;
        }
        const newStops = stops.filter((_, idx) => idx !== index);
        setStops(newStops);
    };
    const updateStop = (index, field, val) => {
        const newStops = [...stops];
        newStops[index] = { ...newStops[index], [field]: val };
        setStops(newStops);
    };
    // Cost calculation
    const baseFare = 60;
    const multiStopFee = (stops.length - 1) * 25;
    const platformFee = 15;
    const totalFare = baseFare + multiStopFee + platformFee;
    const individualCost = stops.length * 75;
    const savings = individualCost - totalFare;
    const handleBookErrand = async () => {
        for (let i = 0; i < stops.length; i++) {
            if (!stops[i].area.trim() || !stops[i].task.trim()) {
                showToast('error', `Please fill out details for Stop #${i + 1}`);
                return;
            }
        }
        try {
            setLoading(true);
            const chainSummary = stops
                .map((s, idx) => `[Stop ${idx + 1}: ${s.name || s.area} - ${s.task}]`)
                .join(' ➔ ');
            const orderId = `NB-CHN-${Math.floor(10000 + Math.random() * 90000)}`;
            // Immediate synchronous local state update via createDelivery
            createDelivery({
                id: orderId,
                customerId: currentUser?.id,
                customerName: currentUser?.fullName || currentUser?.username || 'Customer',
                customerPhone: currentUser?.phone || '',
                pickupAddress: {
                    street: stops[0].name || stops[0].area || '',
                    area: stops[0].area || '',
                    city: stops[0].city || '',
                    pincode: '',
                    contactName: stops[0].name || currentUser?.fullName || 'Sender',
                    contactPhone: currentUser?.phone || ''
                },
                dropAddress: {
                    street: stops[stops.length - 1].name || stops[stops.length - 1].area || '',
                    area: stops[stops.length - 1].area || '',
                    city: stops[stops.length - 1].city || '',
                    pincode: '',
                    contactName: stops[stops.length - 1].name || 'Recipient',
                    contactPhone: ''
                },
                itemDescription: `Errand Chain (${stops.length} Stops): ${chainSummary}`,
                packageWeight: '< 10kg',
                fare: {
                    base: baseFare,
                    distance: multiStopFee,
                    platformFee: platformFee,
                    priorityFee: 0,
                    total: totalFare
                },
                paymentMethod: 'UPI',
                status: 'ACCEPTED',
                agentId: 'AGT-101',
                agentName: 'Vikram Singh',
                agentPhone: '+91 98111 22334',
                deliveryOtp: '749201',
                isStealthMode: isStealthMode,
                timestamps: {
                    placed: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    accepted: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            });
            showToast('success', `Errand chain #${orderId} booked with assigned rider!`, 'Errand Loop Dispatched ✓');
            navigate('/customer/tracking', { state: { newOrderId: orderId } });
        }
        catch (err) {
            showToast('error', 'Could not process booking. Please check stop details.');
        }
        finally {
            setLoading(false);
        }
    };
    return (<div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm transition-colors">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-bold uppercase tracking-wider mb-2 border border-cyan-500/20">
            <Sparkles className="w-3.5 h-3.5"/>
            <span>Multi-Stop Errand Chaining</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Single Rider • Multi-Store Errand Route
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#E2E8F0] mt-1">
            Let 1 verified rider visit multiple stops (Kirana + Pharmacy + Laundry) along an optimal route.
          </p>
        </div>

        <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-2xl text-center sm:text-right shrink-0">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Total Route Savings</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            Save {FORMAT_RUPEE(savings)} (50%)
          </div>
        </div>
      </div>

      {/* Main Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Stops Builder */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Errand Stops Itinerary</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340]">
                {stops.length} Stops
              </span>
            </h2>

            <button onClick={addStop} className="text-xs font-bold text-cyan-500 dark:text-cyan-400 hover:text-cyan-600 flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#282C37] cursor-pointer">
              <Plus className="w-4 h-4"/>
              <span>Add Mid-Stop</span>
            </button>
          </div>

          <div className="space-y-3">
            {stops.map((stop, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === stops.length - 1;
            return (<div key={idx} className="bg-white dark:bg-[#1F222B] p-4 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm relative group transition-colors">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isFirst
                    ? 'bg-cyan-500 text-white font-black'
                    : isLast
                        ? 'bg-emerald-500 text-white font-black'
                        : 'bg-cyan-400 text-white font-bold'}`}>
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {isFirst ? 'Pickup 1' : isLast ? 'Final Delivery Drop' : `Stop #${idx + 1}`}
                      </span>
                    </div>

                    {!isFirst && !isLast && (<button onClick={() => removeStop(idx)} className="text-slate-400 hover:text-rose-500 p-1 rounded-lg transition-colors cursor-pointer" title="Remove Stop">
                        <Trash2 className="w-4 h-4"/>
                      </button>)}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Location / Store Name
                      </label>
                      <input type="text" value={stop.name} onChange={(e) => updateStop(idx, 'name', e.target.value)} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[#E2E8F0] focus:outline-hidden focus:border-cyan-500" placeholder="Store or Place name"/>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Locality / Area
                      </label>
                      <input type="text" value={stop.area} onChange={(e) => updateStop(idx, 'area', e.target.value)} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[#E2E8F0] focus:outline-hidden focus:border-cyan-500" placeholder="e.g. Indiranagar"/>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                        Task Instructions for Rider
                      </label>
                      <input type="text" value={stop.task} onChange={(e) => updateStop(idx, 'task', e.target.value)} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[#E2E8F0] focus:outline-hidden focus:border-cyan-500" placeholder="What should the rider collect or do here?"/>
                    </div>
                  </div>
                </div>);
        })}
          </div>

          {/* Stealth Mode Toggle */}
          <div className="bg-white dark:bg-[#1F222B] p-4 rounded-2xl border border-slate-200 dark:border-[#2E3340] flex items-center justify-between transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#12141A] flex items-center justify-center text-slate-700 dark:text-slate-300">
                <VolumeX className="w-5 h-5"/>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Stealth / Silent Delivery Mode</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Rider sends SMS OTP & avoids ringing doorstep bell</div>
              </div>
            </div>

            <button onClick={() => setIsStealthMode(!isStealthMode)} className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${isStealthMode ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'}`}>
              <div className="bg-white w-4 h-4 rounded-full shadow-md"/>
            </button>
          </div>
        </div>

        {/* Right Column: Fare Breakdown & Booking CTA */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4 transition-colors">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Route Summary & Pricing</h3>

            <div className="space-y-2 text-xs text-slate-600 dark:text-[#E2E8F0] divide-y divide-slate-100 dark:divide-slate-800">
              <div className="flex justify-between pt-1">
                <span>Base First Stop Fare</span>
                <span className="font-mono font-bold">{FORMAT_RUPEE(baseFare)}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span>{stops.length - 1} Additional Stops (@ ₹25/stop)</span>
                <span className="font-mono font-bold">{FORMAT_RUPEE(multiStopFee)}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span>Platform & Insurance Fee</span>
                <span className="font-mono font-bold">{FORMAT_RUPEE(platformFee)}</span>
              </div>
              <div className="flex justify-between pt-3 text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Total Multi-Stop Fare</span>
                <span className="font-mono text-base text-cyan-500 dark:text-cyan-400">{FORMAT_RUPEE(totalFare)}</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-700 dark:text-emerald-400 font-semibold space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4"/>
                <span>Single Rider Optimization</span>
              </div>
              <p className="text-[11px] font-normal leading-relaxed">
                Booking individual couriers would cost {FORMAT_RUPEE(individualCost)}. You save {FORMAT_RUPEE(savings)} with 1 continuous assigned runner!
              </p>
            </div>

            <button onClick={handleBookErrand} disabled={loading} className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-cyan-glow flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer">
              <Bike className="w-4 h-4"/>
              <span>{loading ? 'Dispatching Errand Runner...' : `Book Errand Loop (${FORMAT_RUPEE(totalFare)})`}</span>
              <ArrowRight className="w-4 h-4"/>
            </button>
          </div>
        </div>
      </div>
    </div>);
};
