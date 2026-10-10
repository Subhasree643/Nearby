import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { Package, Bike, Store, ShieldCheck, ArrowRight, Zap, Navigation, CheckCircle2, Sun, Moon, Phone, Mail, Truck, Headphones, Check, Layers, Sparkles, LogOut } from 'lucide-react';
export const LandingPage = () => {
    const navigate = useNavigate();
    const { currentUser, logout } = useApp();
    const { isDark, toggleTheme } = useTheme();
    const { language, setLanguage } = useLanguage();
    const handleBookDispatch = () => {
        if (currentUser) {
            if (currentUser.role === 'customer') {
                navigate('/customer/send');
            }
            else {
                navigate(`/${currentUser.role}`);
            }
        }
        else {
            navigate('/auth/login?role=customer');
        }
    };
    const handleServiceClick = (targetRole) => {
        navigate(`/auth/login?role=${targetRole}`);
    };
    const valueFeatures = [
        {
            title: 'Fast 30-Min Intra-City Dispatch',
            desc: 'Point-to-point courier and emergency errand delivery across metro hubs.',
            icon: <Zap className="w-5 h-5 text-cyan-500"/>,
        },
        {
            title: '100% 6-Digit OTP Handover',
            desc: 'Tamper-proof package security verified strictly by recipient OTP.',
            icon: <ShieldCheck className="w-5 h-5 text-cyan-500"/>,
        },
        {
            title: 'Transparent Distance Pricing',
            desc: 'Upfront rates starting from ₹40 with zero hidden aggregator surge.',
            icon: <CheckCircle2 className="w-5 h-5 text-cyan-500"/>,
        },
        {
            title: 'Live GPS Runner Tracking',
            desc: 'Real-time rider map updates, ETA milestones, and direct calls.',
            icon: <Navigation className="w-5 h-5 text-cyan-500"/>,
        },
    ];
    return (<div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col font-sans selection:bg-cyan-500/20 selection:text-cyan-500 transition-colors duration-200">
      
      {/* ========================================================= */}
      {/* 1. CLEAN TOP NAVIGATION BAR                               */}
      {/* ========================================================= */}
      <header className="bg-white/95 dark:bg-[#16181F]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#2E3340] py-3.5 px-4 sm:px-8 sticky top-0 z-50 shadow-xs transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-cyan-400 flex items-center justify-center shadow-cyan-glow group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5 text-white font-bold"/>
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                Nearby <span className="text-cyan-500">Logistics</span>
              </span>
              <span className="text-[10px] text-cyan-600 dark:text-cyan-400 block uppercase tracking-widest font-bold">
                Intra-City Delivery Network
              </span>
            </div>
          </Link>

          {/* Center Links */}
          <nav className="hidden lg:flex items-center space-x-7 text-xs font-bold text-slate-700 dark:text-slate-300">
            <a href="#services" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Services</a>
            <a href="#who-we-serve" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Who We Serve</a>
            <a href="#support" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Support</a>
          </nav>

          {/* Right Action Items */}
          <div className="flex items-center gap-3">
            {/* Explicit Bilingual Switcher */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] shadow-xs">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  language === 'en'
                    ? 'bg-cyan-500 text-white shadow-cyan-glow font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Switch entire site to English"
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  language === 'ta'
                    ? 'bg-cyan-500 text-white shadow-cyan-glow font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Switch entire site to தமிழ்"
              >
                தமிழ்
              </button>
            </div>

            {/* Theme Toggle */}
            <button onClick={toggleTheme} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-all cursor-pointer" title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              {isDark ? <Sun className="w-4 h-4 text-cyan-400"/> : <Moon className="w-4 h-4 text-slate-600"/>}
            </button>

            {currentUser ? (<div className="flex items-center gap-2">
                <button onClick={() => navigate(`/${currentUser.role}`)} className="bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-cyan-glow flex items-center gap-1.5 transition-all cursor-pointer">
                  <span>Dashboard ({currentUser.fullName?.split(' ')[0] || currentUser.username})</span>
                  <ArrowRight className="w-3.5 h-3.5"/>
                </button>

                <button onClick={() => {
                logout();
                navigate('/auth/login');
            }} className="border border-slate-300 dark:border-[#2E3340] hover:border-rose-500/50 hover:bg-rose-500/10 text-slate-700 dark:text-slate-300 hover:text-rose-500 text-xs font-bold px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5" title="Log out and switch account">
                  <LogOut className="w-3.5 h-3.5"/>
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>) : (<>
                <button onClick={() => navigate('/auth/login')} className="border border-slate-300 dark:border-[#2E3340] hover:border-cyan-500 bg-white hover:bg-slate-50 dark:bg-[#1F222B] dark:hover:bg-[#282C37] text-slate-800 dark:text-slate-200 text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer shadow-xs">
                  Sign In
                </button>

                <button onClick={() => navigate('/auth/register')} className="bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-black px-4 py-2 rounded-xl shadow-cyan-glow flex items-center gap-1.5 transition-all transform hover:-translate-y-0.5 cursor-pointer">
                  <span>Create Account</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[3]"/>
                </button>
              </>)}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. CLEAN, MODERN HERO SECTION                             */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden pt-16 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-cyan-50/40 via-white to-white dark:from-[#12141A] dark:via-[#16181F] dark:to-[#12141A] border-b border-slate-200 dark:border-[#2E3340] transition-colors">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[350px] hero-radial-glow pointer-events-none opacity-30 dark:opacity-70"/>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          
          {/* Hero Left: Engaging Headline & Action CTAs */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500"/>
              <span>Express Intra-City Delivery Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-serif font-black text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Fast, Reliable Intra-City <br />
              <span className="text-cyan-500 font-serif italic font-bold">Delivery & Logistics.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-[#CBD5E1] max-w-xl leading-relaxed">
              Your trusted partner for express parcel dispatch, personal essentials, local store fulfillment, and multi-stop courier deliveries in under 30 minutes.
            </p>

            {/* Core Value Highlights */}
            <div className="grid grid-cols-2 gap-3 max-w-md mx-auto lg:mx-0 pt-2 text-left">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-cyan-500 shrink-0"/>
                <span>Transparent Distance Rates</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-cyan-500 shrink-0"/>
                <span>6-Digit OTP Verification</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Navigation className="w-4 h-4 text-cyan-500 shrink-0"/>
                <span>Live GPS Radar Updates</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Bike className="w-4 h-4 text-cyan-500 shrink-0"/>
                <span>Fast 5-Min Rider Matching</span>
              </div>
            </div>

            {/* Hero Main Action Buttons */}
            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <button onClick={handleBookDispatch} className="bg-cyan-500 hover:bg-cyan-600 text-white text-sm font-black px-7 py-3.5 rounded-xl shadow-cyan-glow flex items-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer">
                <span>Send a Parcel</span>
                <ArrowRight className="w-4 h-4 stroke-[3]"/>
              </button>

              <a href="#who-we-serve" className="bg-slate-50 hover:bg-slate-100 dark:bg-[#1F222B] dark:hover:bg-[#282C37] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-[#2E3340] text-sm font-bold px-6 py-3.5 rounded-xl transition-all cursor-pointer shadow-xs">
                Explore 4 Portals
              </a>
            </div>
          </div>

          {/* Hero Right: Clean Visual Feature Showcase */}
          <div className="lg:col-span-5 space-y-4">
            {/* Feature Card 1: Express Delivery */}
            <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex items-start gap-4 hover:border-cyan-500/50 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5"/>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Express Doorstep Courier
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Send documents, keys, chargers, medicines, and packages across town in under 30 mins.
                </p>
              </div>
            </div>

            {/* Feature Card 2: Store Fulfillment */}
            <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex items-start gap-4 hover:border-cyan-500/50 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5"/>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Hyperlocal Store Dispatches
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Neighborhood kirana, chemist, and bakery orders fulfilled instantly with zero commission.
                </p>
              </div>
            </div>

            {/* Feature Card 3: Multi-Stop Chaining */}
            <div className="bg-white dark:bg-[#1F222B] p-5 rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-sm flex items-start gap-4 hover:border-cyan-500/50 transition-colors">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5"/>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Multi-Stop Errand Chaining
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Single rider visits multiple locations (alterations, laundry, returns) in one optimized loop.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. CORE VALUE PROPOSITIONS                                */}
      {/* ========================================================= */}
      <section className="bg-white dark:bg-[#16181F] border-b border-slate-200 dark:border-[#2E3340] py-8 px-4 sm:px-6 lg:px-8 shadow-xs transition-colors">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {valueFeatures.map((feat, idx) => (<div key={idx} className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                {feat.icon}
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  {feat.title}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </div>))}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 4. CORE SERVICES SECTION                                  */}
      {/* ========================================================= */}
      <section id="services" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            <Zap className="w-4 h-4"/>
            Our Logistics Services
          </div>
          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Designed for Fast, Flexible City Deliveries
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Meeting personal courier, retail store fulfillment, and multi-stop transportation needs with high reliability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Service 1: Personal Courier */}
          <div className="bg-white dark:bg-[#1F222B] p-7 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1">
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center border border-cyan-500/20 group-hover:scale-105 transition-transform">
                  <Package className="w-6 h-6"/>
                </div>
                <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                  Under 30 Mins
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Personal & SME Courier
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] leading-relaxed mb-5">
                On-demand doorstep pickup and drop-off for keys, chargers, office documents, medicines, or parcels up to 20 kg.
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Transparent distance fare from ₹40</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Live GPS radar runner tracking</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>6-digit OTP delivery security</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#2E3340] flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                For Individuals & Businesses
              </span>
              <button onClick={() => handleServiceClick('customer')} className="text-xs font-extrabold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 flex items-center gap-1 group-hover:translate-x-1 transition-transform cursor-pointer">
                <span>Send Package</span>
                <ArrowRight className="w-3.5 h-3.5"/>
              </button>
            </div>
          </div>

          {/* Service 2: Store Delivery */}
          <div className="bg-white dark:bg-[#1F222B] p-7 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1">
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center border border-cyan-500/20 group-hover:scale-105 transition-transform">
                  <Store className="w-6 h-6"/>
                </div>
                <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                  For Merchants
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Hyperlocal Store Fulfillment
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] leading-relaxed mb-5">
                Instant delivery dispatches for neighborhood kirana, pharmacies, and bakeries with 30-day Digital Khata credit.
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>WhatsApp order courier integration</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Automated 30-day customer Khata ledger</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>0% commission on your retail sales</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#2E3340] flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                For Retail Merchants
              </span>
              <button onClick={() => handleServiceClick('shop')} className="text-xs font-extrabold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 flex items-center gap-1 group-hover:translate-x-1 transition-transform cursor-pointer">
                <span>Partner as Store</span>
                <ArrowRight className="w-3.5 h-3.5"/>
              </button>
            </div>
          </div>

          {/* Service 3: Multi-Stop Fleet */}
          <div className="bg-white dark:bg-[#1F222B] p-7 rounded-3xl border border-slate-200 dark:border-[#2E3340] shadow-sm hover:border-cyan-500/40 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1">
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center border border-cyan-500/20 group-hover:scale-105 transition-transform">
                  <Truck className="w-6 h-6"/>
                </div>
                <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                  Multi-Stop Runner
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Multi-Stop Errand Chaining
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] leading-relaxed mb-5">
                Multi-destination errand runs for boutique alterations, laundry pickups, dry cleaning, and return pickups in a single route.
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#2E3340]">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Up to 5 sequential drop-off points</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Real-time checklist verification</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-cyan-500 shrink-0"/>
                  <span>Consolidated transparent flat fare</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-[#2E3340] flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                For Delivery Drivers
              </span>
              <button onClick={() => handleServiceClick('agent')} className="text-xs font-extrabold text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 flex items-center gap-1 group-hover:translate-x-1 transition-transform cursor-pointer">
                <span>Join as Driver</span>
                <ArrowRight className="w-3.5 h-3.5"/>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. WHO WE SERVE SECTION                                   */}
      {/* ========================================================= */}
      <section id="who-we-serve" className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-[#16181F]/50 border-y border-slate-200 dark:border-[#2E3340] transition-colors">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 uppercase tracking-wider border border-cyan-500/20">
              Platform Portals
            </span>
            <h3 className="text-2xl sm:text-4xl font-serif font-bold text-slate-900 dark:text-white">
              Dedicated Logistics Portals
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Select your role to sign in or register your account with dedicated workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Customer Role */}
            <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50 flex flex-col justify-between transition-all group hover:-translate-y-1 shadow-xs">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-4">
                  <Package className="w-5 h-5"/>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">Customer</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Send parcels across town, track live runner GPS in real-time, and order from local stores.
                </p>
              </div>
              <div className="pt-6 space-y-2">
                <button onClick={() => navigate('/auth/login?role=customer')} className="w-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-cyan-glow cursor-pointer">
                  Customer Login
                </button>
                <button onClick={() => navigate('/auth/register?role=customer')} className="w-full bg-slate-50 dark:bg-[#12141A] hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 rounded-xl border border-slate-200 dark:border-[#2E3340] transition-all cursor-pointer">
                  Sign Up
                </button>
              </div>
            </div>

            {/* Delivery Driver Role */}
            <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50 flex flex-col justify-between transition-all group hover:-translate-y-1 shadow-xs">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-4">
                  <Bike className="w-5 h-5"/>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">Driver Partner</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Accept nearby dispatches, scan QR codes, verify 6-digit OTP, and earn daily payouts.
                </p>
              </div>
              <div className="pt-6 space-y-2">
                <button onClick={() => navigate('/auth/login?role=agent')} className="w-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-cyan-glow cursor-pointer">
                  Driver Login
                </button>
                <button onClick={() => navigate('/auth/register?role=agent')} className="w-full bg-slate-50 dark:bg-[#12141A] hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 rounded-xl border border-slate-200 dark:border-[#2E3340] transition-all cursor-pointer">
                  Register as Driver
                </button>
              </div>
            </div>

            {/* Merchant Shop Role */}
            <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50 flex flex-col justify-between transition-all group hover:-translate-y-1 shadow-xs">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-4">
                  <Store className="w-5 h-5"/>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">Shop Merchant</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Dispatch WhatsApp orders instantly, manage catalog stock, and track 30-day Khata ledgers.
                </p>
              </div>
              <div className="pt-6 space-y-2">
                <button onClick={() => navigate('/auth/login?role=shop')} className="w-full bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-cyan-glow cursor-pointer">
                  Merchant Login
                </button>
                <button onClick={() => navigate('/auth/register?role=shop')} className="w-full bg-slate-50 dark:bg-[#12141A] hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 rounded-xl border border-slate-200 dark:border-[#2E3340] transition-all cursor-pointer">
                  Register Store
                </button>
              </div>
            </div>

            {/* Ops Admin Role */}
            <div className="bg-white dark:bg-[#1F222B] p-6 rounded-2xl border border-slate-200 dark:border-[#2E3340] hover:border-cyan-500/50 flex flex-col justify-between transition-all group hover:-translate-y-1 shadow-xs">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5"/>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-white">Ops Tower Admin</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  Live dispatch radar, fleet telemetry, runner KYC approvals, and cash reconciliation.
                </p>
              </div>
              <div className="pt-6 space-y-2">
                <button onClick={() => navigate('/auth/login?role=admin')} className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold py-2.5 rounded-xl transition-all shadow-xs cursor-pointer">
                  Admin Tower Login
                </button>
                <div className="text-[11px] text-center text-slate-400 py-1 font-medium">
                  Internal Ops Access
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 6. SUPPORT & HOTLINE SECTION                              */}
      {/* ========================================================= */}
      <section id="support" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="bg-slate-900 rounded-3xl p-8 sm:p-10 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-2 max-w-xl text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-wider">
              <Headphones className="w-4 h-4"/>
              Direct Operations Support
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif font-black">
              Need immediate dispatch assistance?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Our operations coordinators and live fleet managers are available 24/7 across metro hubs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a href="tel:9845012847" className="bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-black px-6 py-3.5 rounded-xl shadow-md transition-all flex items-center gap-2">
              <Phone className="w-4 h-4"/>
              <span>Call Hotline: 503-463-8696</span>
            </a>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 7. CLEAN CORPORATE LOGISTICS FOOTER                       */}
      {/* ========================================================= */}
      <footer className="bg-white dark:bg-[#16181F] text-slate-900 dark:text-white py-12 border-t border-slate-200 dark:border-[#2E3340] mt-auto text-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand & Direct Contact */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500 flex items-center justify-center font-bold text-white shadow-cyan-glow">
                  <Package className="w-5 h-5 text-white"/>
                </div>
                <div>
                  <span className="font-black text-base text-slate-900 dark:text-white block">Nearby Logistics</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Intra-City Delivery Platform</span>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] leading-relaxed">
                Technology-driven intra-city courier, transport, and hyperlocal dispatch platform.
              </p>

              <div className="space-y-1.5 pt-2 text-xs font-bold">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Phone className="w-4 h-4 text-cyan-500"/>
                  <span>503-463-8696 / +91 98450 12847</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Mail className="w-4 h-4 text-cyan-500"/>
                  <a href="mailto:hello@nearbyapp.in" className="text-cyan-600 dark:text-cyan-400 hover:underline">hello@nearbyapp.in</a>
                </div>
              </div>
            </div>

            {/* Services */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Services</h4>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li><a href="#services" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">SME & Personal Courier</a></li>
                <li><a href="#services" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Hyperlocal Store Delivery</a></li>
                <li><a href="#services" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Multi-Stop Errand Chaining</a></li>
                <li><a href="#services" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Digital Khata Ledgers</a></li>
              </ul>
            </div>

            {/* Portals */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Portals</h4>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li><Link to="/auth/login?role=customer" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Customer Portal</Link></li>
                <li><Link to="/auth/login?role=agent" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Driver Partner Portal</Link></li>
                <li><Link to="/auth/login?role=shop" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Merchant Shop Portal</Link></li>
                <li><Link to="/auth/login?role=admin" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Ops Admin Control Tower</Link></li>
              </ul>
            </div>

            {/* Quick Actions */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 dark:text-white">Quick Actions</h4>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li><Link to="/auth/login?role=customer" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Send a Parcel</Link></li>
                <li><Link to="/auth/register?role=agent" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Join as Rider</Link></li>
                <li><Link to="/auth/register" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Create Free Account</Link></li>
                <li><Link to="/auth/login" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Sign In to Portal</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-[#2E3340] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 dark:text-slate-400 text-[11px]">
            <div>
              © 2026 <strong className="text-slate-700 dark:text-slate-300">Nearby Tech Pvt Ltd</strong>. All rights reserved.
            </div>
            <div>
              100% 6-Digit OTP Protected • Zero Merchant Commission • Verified Delivery Fleet
            </div>
          </div>
        </div>
      </footer>
    </div>);
};
export default LandingPage;
