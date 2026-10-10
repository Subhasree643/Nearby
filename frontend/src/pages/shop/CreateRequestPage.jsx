import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FORMAT_RUPEE } from '../../theme/colors';
import { User, Package, CreditCard, Calendar, Zap, ArrowRight, CheckCircle2, Bike } from 'lucide-react';
export const CreateRequestPage = () => {
    const navigate = useNavigate();
    const { currentUser, createDelivery, khataAccounts, availableDrivers } = useApp();
    // Form states
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [dropStreet, setDropStreet] = useState('');
    const [dropArea, setDropArea] = useState('Indiranagar');
    const [dropLandmark, setDropLandmark] = useState('');
    const [itemDescription, setItemDescription] = useState('');
    const [timing, setTiming] = useState('NOW');
    const [scheduledDate, setScheduledDate] = useState('2026-08-27T18:00');
    // Driver Assignment Preference State
    const [assignmentMode, setAssignmentMode] = useState('AUTO_BROADCAST');
    const [selectedDriverId, setSelectedDriverId] = useState(availableDrivers[0]?.id || '');
    // Khata vs COD toggle
    const [isBilledToKhata, setIsBilledToKhata] = useState(false);
    const [codAmount, setCodAmount] = useState('');
    // Validation
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    // Matched Khata customer if any
    const matchedKhata = khataAccounts.find((k) => k.customerPhone === customerPhone.trim());
    const handleSelectKhataCustomer = (customer) => {
        setCustomerName(customer.customerName);
        setCustomerPhone(customer.customerPhone);
        setIsBilledToKhata(true);
        setErrors({});
    };
    const validate = () => {
        const newErrors = {};
        if (!customerName.trim())
            newErrors.customerName = 'Customer name is required.';
        if (!customerPhone.trim()) {
            newErrors.customerPhone = 'Customer mobile number is required.';
        }
        else if (!/^[6-9]\d{9}$/.test(customerPhone.trim())) {
            newErrors.customerPhone = 'Enter a valid 10-digit Indian mobile number (starts with 6-9).';
        }
        if (!dropStreet.trim())
            newErrors.dropStreet = 'Customer drop address is required.';
        if (!itemDescription.trim())
            newErrors.itemDescription = 'Item description is required.';
        if (!isBilledToKhata) {
            if (!codAmount || Number(codAmount) <= 0) {
                newErrors.codAmount = 'When Khata is OFF, a valid COD amount greater than ₹0 is required.';
            }
        }
        if (timing === 'SCHEDULED' && !scheduledDate) {
            newErrors.scheduledDate = 'Please select a scheduled pickup time.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        setTouched({
            customerName: true,
            customerPhone: true,
            dropStreet: true,
            itemDescription: true,
            codAmount: true,
            scheduledDate: true,
        });
        if (!validate())
            return;
        const chosenDriver = availableDrivers.find(d => d.id === selectedDriverId);
        createDelivery({
            sourceType: 'SHOP_PICKUP',
            direction: 'SEND',
            timing,
            scheduledTime: timing === 'SCHEDULED' ? scheduledDate : undefined,
            assignmentMode,
            requestedAgentId: assignmentMode === 'SPECIFIC_DRIVER' ? selectedDriverId : undefined,
            requestedAgentName: assignmentMode === 'SPECIFIC_DRIVER' ? chosenDriver?.fullName : undefined,
            customerName,
            customerPhone,
            shopId: currentUser?.id,
            shopName: currentUser?.shopName || 'Registered Merchant',
            shopCategory: currentUser?.shopCategory || 'Groceries & Daily Essentials',
            pickupAddress: {
                street: currentUser?.shopAddress || 'Store Pickup Counter',
                area: currentUser?.shopAddress?.split(',')?.[0] || 'Store Locality',
                city: '',
                contactName: currentUser?.fullName || 'Shop Counter',
                contactPhone: currentUser?.phone || '',
            },
            dropAddress: {
                street: dropStreet,
                area: dropArea,
                city: '',
                landmark: dropLandmark,
                contactName: customerName,
                contactPhone: customerPhone,
            },
            itemDescription,
            isPriority: false,
            isBilledToKhata,
            codAmount: isBilledToKhata ? 0 : Number(codAmount),
            paymentMethod: isBilledToKhata ? 'KHATA' : 'COD',
            fare: {
                base: 40,
                distance: 36,
                platformFee: 5,
                priorityFee: 0,
                total: 81,
            },
        });
        navigate('/shop');
    };
    return (<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Create Delivery Request
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Dispatch a package for orders placed by your customers via WhatsApp, telephone, or shop counter.
        </p>
      </div>

      {/* Quick Select Existing Khata Customers */}
      {khataAccounts.length > 0 && (<div className="bg-white dark:bg-[#1F222B] p-5 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-2">
          <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-cyan-500"/> Quick Select Registered Khata Customer
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {khataAccounts.map((k) => (<button key={k.id} type="button" onClick={() => handleSelectKhataCustomer(k)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-50 dark:bg-cyan-950/40 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 text-slate-900 dark:text-white text-xs font-bold border border-cyan-200 dark:border-cyan-800/40 transition-colors cursor-pointer">
                <User className="w-3 h-3 text-cyan-600 dark:text-cyan-400"/>
                <span>{k.customerName}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">(Limit: {FORMAT_RUPEE(k.creditLimit)})</span>
              </button>))}
          </div>
        </div>)}

      {/* Main Request Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Details Card */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-500"/> Customer Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Customer Full Name <span className="text-rose-500">*</span>
              </label>
              <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Rajesh Kumar" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 ${touched.customerName && errors.customerName ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20' : 'border-slate-200 dark:border-[#2E3340]'}`}/>
              {touched.customerName && errors.customerName && (<p className="mt-1 text-xs text-rose-600 dark:text-rose-400">⚠ {errors.customerName}</p>)}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Customer Mobile Phone (10 digits) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">+91</span>
                <input type="tel" maxLength={10} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="e.g. 9845012847" className={`w-full pl-12 pr-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 ${touched.customerPhone && errors.customerPhone ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20' : 'border-slate-200 dark:border-[#2E3340]'}`}/>
              </div>
              {touched.customerPhone && errors.customerPhone && (<p className="mt-1 text-xs text-rose-600 dark:text-rose-400">⚠ {errors.customerPhone}</p>)}
            </div>
          </div>

          {/* Drop Address */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Drop-off Address (House / Apt / Street) <span className="text-rose-500">*</span>
            </label>
            <input type="text" value={dropStreet} onChange={(e) => setDropStreet(e.target.value)} placeholder="e.g. Flat 302, Sai Residency, 6th Cross" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 ${touched.dropStreet && errors.dropStreet ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20' : 'border-slate-200 dark:border-[#2E3340]'}`}/>
            {touched.dropStreet && errors.dropStreet && (<p className="mt-1 text-xs text-rose-600 dark:text-rose-400">⚠ {errors.dropStreet}</p>)}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Area / Locality</label>
              <select value={dropArea} onChange={(e) => setDropArea(e.target.value)} className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500">
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Indiranagar</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Koramangala</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Bellandur</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">HSR Layout</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Whitefield</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Jayanagar</option>
                <option className="bg-white dark:bg-[#1F222B] text-slate-900 dark:text-white">Malleshwaram</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Landmark (Optional)</label>
              <input type="text" value={dropLandmark} onChange={(e) => setDropLandmark(e.target.value)} placeholder="e.g. Near BDA Complex" className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"/>
            </div>
          </div>
        </div>

        {/* Item & Timing Details Card */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-cyan-500"/> Item & Dispatch Schedule
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Item Description & Packing Details <span className="text-rose-500">*</span>
            </label>
            <input type="text" value={itemDescription} onChange={(e) => setItemDescription(e.target.value)} placeholder="e.g. 5kg Aashirvaad Atta, 2L Fortune Oil, Spices grocery pack" className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 ${touched.itemDescription && errors.itemDescription ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20' : 'border-slate-200 dark:border-[#2E3340]'}`}/>
            {touched.itemDescription && errors.itemDescription && (<p className="mt-1 text-xs text-rose-600 dark:text-rose-400">⚠ {errors.itemDescription}</p>)}
          </div>

          {/* Timing Toggle */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Dispatch Timing</label>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setTiming('NOW')} className={`p-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${timing === 'NOW'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340]'}`}>
                <Zap className="w-4 h-4 text-amber-300"/>
                <span>Immediate Dispatch (Now)</span>
              </button>

              <button type="button" onClick={() => setTiming('SCHEDULED')} className={`p-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${timing === 'SCHEDULED'
            ? 'bg-cyan-500 text-white shadow-cyan-glow'
            : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-[#2E3340]'}`}>
                <Calendar className="w-4 h-4 text-cyan-300"/>
                <span>Schedule for Later</span>
              </button>
            </div>

            {timing === 'SCHEDULED' && (<div className="mt-3">
                <input type="datetime-local" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="px-3.5 py-2 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs font-medium text-slate-900 dark:text-white"/>
              </div>)}
          </div>
        </div>

        {/* Khata vs COD Billing Switch */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/40">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-cyan-500"/>
                Bill to Customer's Digital Khata instead of COD
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                When enabled, the rider will not collect cash at delivery. The amount is added to customer's monthly ledger.
              </p>
            </div>

            <input type="checkbox" checked={isBilledToKhata} onChange={(e) => setIsBilledToKhata(e.target.checked)} className="w-6 h-6 accent-cyan-500 cursor-pointer"/>
          </div>

          {/* Conditional Input */}
          {!isBilledToKhata ? (<div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                  COD Amount to be Collected by Rider (₹) <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">Paid in cash / UPI scan at doorstep</span>
              </div>
              <input type="number" min={1} value={codAmount} onChange={(e) => setCodAmount(e.target.value)} placeholder="e.g. 850" className={`w-full px-3.5 py-2.5 bg-white dark:bg-[#1F222B] border rounded-xl text-base font-bold font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 ${touched.codAmount && errors.codAmount ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20' : 'border-slate-200 dark:border-[#2E3340]'}`}/>
              {touched.codAmount && errors.codAmount && (<p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">⚠ {errors.codAmount}</p>)}
            </div>) : (<div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs text-emerald-900 dark:text-emerald-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400"/>
                <span>
                  <strong>Khata Billed:</strong> No COD collection required from recipient at delivery.
                </span>
              </div>
              {matchedKhata && (<span className="font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full text-[11px]">
                  Avail Credit: {FORMAT_RUPEE(matchedKhata.creditLimit - matchedKhata.outstandingBalance)}
                </span>)}
            </div>)}
        </div>

        {/* Driver Assignment Preference Card */}
        <div className="bg-white dark:bg-[#1F222B] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm space-y-5 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#2E3340]">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Bike className="w-4 h-4 text-cyan-500"/> Delivery Partner Assignment Preference
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose whether to auto-broadcast this order to all nearby fleet riders or assign a specific delivery partner.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800/40 shrink-0 self-start sm:self-auto">
              {availableDrivers.length} Online Drivers in Zone
            </span>
          </div>

          {/* Option Selection Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mode 1: Auto Broadcast */}
            <div onClick={() => setAssignmentMode('AUTO_BROADCAST')} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${assignmentMode === 'AUTO_BROADCAST'
            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs'
            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500 text-white flex items-center justify-center font-black text-xs shrink-0">
                    ⚡
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      Auto-Broadcast to Fleet
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-bold">Fastest</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      First available online driver within 3km accepts and dispatches to your shop.
                    </div>
                  </div>
                </div>
                <input type="radio" name="shopDriverAssignMode" checked={assignmentMode === 'AUTO_BROADCAST'} onChange={() => setAssignmentMode('AUTO_BROADCAST')} className="w-4 h-4 accent-cyan-500 mt-1"/>
              </div>
            </div>

            {/* Mode 2: Specific Driver */}
            <div onClick={() => setAssignmentMode('SPECIFIC_DRIVER')} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${assignmentMode === 'SPECIFIC_DRIVER'
            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs'
            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-500 text-white flex items-center justify-center font-black text-xs shrink-0">
                    👤
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      Choose Specific Driver
                      <span className="text-[10px] bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded font-bold">Preferred</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Select a preferred delivery rider by rating, vehicle, and real-time distance.
                    </div>
                  </div>
                </div>
                <input type="radio" name="shopDriverAssignMode" checked={assignmentMode === 'SPECIFIC_DRIVER'} onChange={() => setAssignmentMode('SPECIFIC_DRIVER')} className="w-4 h-4 accent-cyan-500 mt-1"/>
              </div>
            </div>
          </div>

          {/* Specific Driver Selection Grid */}
          {assignmentMode === 'SPECIFIC_DRIVER' && (<div className="space-y-3 pt-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span>Select from Nearby Fleet Partners:</span>
                <span className="text-[11px] text-cyan-600 dark:text-cyan-400 lowercase font-normal">Click to assign</span>
              </div>

              {availableDrivers.length === 0 ? (<div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto">
                    <Bike className="w-5 h-5"/>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    No individual delivery partners registered yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Auto-Broadcast mode is active. Once placed, your dispatch will automatically broadcast to active fleet riders in real time.
                  </p>
                </div>) : (<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                  {availableDrivers.map((driver) => {
                    const isSelected = selectedDriverId === driver.id;
                    return (<div key={driver.id} onClick={() => setSelectedDriverId(driver.id)} className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-3 ${isSelected
                            ? 'border-cyan-500 bg-cyan-500/10 shadow-xs ring-1 ring-cyan-500/30'
                            : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50 dark:bg-[#12141A]'}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <img src={driver.avatar} alt={driver.fullName} className="w-11 h-11 rounded-xl object-cover ring-2 ring-cyan-500/40"/>
                            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-[#1F222B] rounded-full"/>
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                {driver.fullName}
                              </div>
                              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                ★ {driver.rating}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1 mt-0.5">
                              <Bike className="w-3 h-3 text-cyan-500 shrink-0"/>
                              <span>{driver.vehicleNo} ({driver.vehicleModel})</span>
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-2 mt-0.5">
                              <span>📍 {driver.currentLocationArea}</span>
                              <span>•</span>
                              <span className="text-cyan-600 dark:text-cyan-400 font-semibold">{driver.distanceKm} km ({driver.etaMins}m ETA)</span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1.5">
                          <input type="radio" name="shopSpecificDriverId" checked={isSelected} onChange={() => setSelectedDriverId(driver.id)} className="w-4 h-4 accent-cyan-500 cursor-pointer"/>
                          <span className="text-[10px] text-slate-400 font-mono">+91 {driver.phone.slice(-4)}</span>
                        </div>
                      </div>);
                })}
                </div>)}
            </div>)}
        </div>

        {/* Courier Dispatch Action */}
        <button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-4 rounded-2xl shadow-cyan-glow flex items-center justify-center gap-2 text-sm transition-all cursor-pointer">
          <span>Dispatch Delivery Courier (₹81 Delivery Fee)</span>
          <ArrowRight className="w-4 h-4"/>
        </button>
      </form>
    </div>);
};
