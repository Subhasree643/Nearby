import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { Package, Bike, Store, Eye, EyeOff, User, Phone, Mail, Lock, UploadCloud, CheckCircle2, ArrowRight, ArrowLeft, Clock, AlertCircle, Sun, Moon, Loader2, ShieldCheck, Check, MapPin } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { api } from '../../services/api';
import { storeTokens } from '../../utils/jwt';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, showToast } = useApp();
  const { isDark, toggleTheme } = useTheme();

  const roleParam = searchParams.get('role') || 'customer';
  const [role, setRole] = useState(roleParam === 'admin' ? 'customer' : roleParam);

  const [loading, setLoading] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState(null); // 'CUSTOMER_VERIFY_SENT' | 'PARTNER_PENDING'
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [generalError, setGeneralError] = useState('');

  // Form Fields
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    // Agent
    vehicleNo: '',
    dlNumber: '',
    emergencyContact: '',
    insuranceNo: '',
    dlDocument: '',
    govIdDocument: '',
    // Shop
    shopName: '',
    shopCategory: 'Groceries & Daily Essentials',
    shopAddress: '',
    gstin: '',
    fssaiNumber: '',
    location: null,
    shopPhotoDocument: '',
    ownerIdDocument: '',
  });

  const [uploadingDoc, setUploadingDoc] = useState({});

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isGoogleLinked, setIsGoogleLinked] = useState(false);
  const [googleProfile, setGoogleProfile] = useState(null);

  useEffect(() => {
    if (roleParam && ['customer', 'agent', 'shop'].includes(roleParam)) {
      setRole(roleParam);
    }
    const emailParam = searchParams.get('email');
    const nameParam = searchParams.get('name');
    if (emailParam || nameParam) {
      setFormData((prev) => ({
        ...prev,
        email: emailParam || prev.email,
        fullName: nameParam || prev.fullName,
        username: emailParam ? emailParam.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : prev.username,
      }));
    }
  }, [roleParam, searchParams]);

  const handleGoogleSuccess = (profile) => {
    setGoogleProfile(profile);
    setIsGoogleLinked(true);
    setFormData((prev) => ({
      ...prev,
      fullName: profile.name || prev.fullName,
      email: profile.email || prev.email,
      username: profile.email ? profile.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : prev.username,
    }));
    showToast('success', `Google Identity verified (${profile.email})! Please complete the required profile details.`, 'Identity Connected ✓');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleFileUpload = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'File size exceeds 5MB limit.', 'File Too Large');
      return;
    }

    setUploadingDoc((prev) => ({ ...prev, [field]: true }));
    try {
      const res = await api.uploadDocument(file, field);
      if (res && res.success && (res.url || res.data?.url)) {
        const fileUrl = res.url || res.data?.url;
        setFormData((prev) => ({ ...prev, [field]: fileUrl }));
        if (fieldErrors[field]) {
          setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
        }
        showToast('success', 'Document uploaded securely.', 'Upload Complete ✓');
      } else {
        showToast('error', res?.message || 'Failed to upload document.', 'Upload Error');
      }
    } catch (err) {
      showToast('error', err?.message || 'Error uploading document.', 'Upload Error');
    } finally {
      setUploadingDoc((prev) => ({ ...prev, [field]: false }));
    }
  };

  const validate = () => {
    const errs = {};

    if (!isGoogleLinked) {
      if (!formData.username.trim()) errs.username = 'Username is required.';
      else if (formData.username.trim().length < 3) errs.username = 'Username must be at least 3 characters.';

      if (!formData.email.trim()) errs.email = 'Email address is required.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) errs.email = 'Invalid email address.';

      if (!formData.password) errs.password = 'Password is required.';
      else if (formData.password.length < 8) errs.password = 'Password must be at least 8 characters.';

      if (formData.password !== formData.confirmPassword) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    }

    if (!formData.fullName.trim()) errs.fullName = 'Full name is required.';

    if (!formData.phone.trim()) {
      errs.phone = '10-digit mobile phone number is required.';
    } else if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      errs.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    // Role-specific validations
    if (role === 'agent') {
      if (!formData.vehicleNo?.trim()) errs.vehicleNo = 'Vehicle registration number is required (e.g. TN 01 AB 1234).';
      if (!formData.dlNumber?.trim() && !formData.insuranceNo?.trim()) {
        errs.insuranceNo = 'Driving license or insurance policy number is required.';
      }
      if (formData.emergencyContact?.trim() && !/^[6-9]\d{9}$/.test(formData.emergencyContact.trim())) {
        errs.emergencyContact = 'Emergency contact must be a valid 10-digit mobile number.';
      }
    }

    if (role === 'shop') {
      if (!formData.shopName?.trim()) errs.shopName = 'Shop / Business name is required.';
      if (!formData.shopAddress?.trim()) errs.shopAddress = 'Physical shop address is required.';

      const hasGstin = Boolean(formData.gstin?.trim());
      const hasFssai = Boolean(formData.fssaiNumber?.trim());

      if (!hasGstin && !hasFssai) {
        errs.gstin = 'Provide either 15-character GSTIN or 14-digit FSSAI number.';
        errs.fssaiNumber = 'Provide either 14-digit FSSAI or 15-character GSTIN.';
      } else {
        if (hasGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(formData.gstin.trim())) {
          errs.gstin = 'GST Number must be a valid 15-character GSTIN (e.g. 33AAAAA0000A1Z5).';
        }
        if (hasFssai && !/^[0-9]{14}$/.test(formData.fssaiNumber.trim())) {
          errs.fssaiNumber = 'FSSAI License must be exactly 14 digits (e.g. 12423008000123).';
        }
      }
    }

    setFieldErrors(errs);
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      const fieldNames = {
        fullName: 'Full Name',
        phone: '10-Digit Mobile Number',
        shopName: 'Shop Name',
        shopAddress: 'Physical Shop Address',
        gstin: 'GSTIN / FSSAI License',
        fssaiNumber: 'GSTIN / FSSAI License',
        vehicleNo: 'Vehicle Number',
        insuranceNo: 'DL / Insurance Policy'
      };
      const missingList = [...new Set(Object.keys(validationErrors).map((k) => fieldNames[k] || k))];
      setGeneralError(`Please complete required fields: ${missingList.join(', ')}.`);
      return;
    }

    setLoading(true);

    try {
      if (role === 'customer' && !isGoogleLinked) {
        // Customer standard email registration
        const res = await api.register({
          username: formData.username.trim(),
          email: formData.email.trim(),
          password: formData.password,
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          role: 'customer',
        });

        setLoading(false);
        if (res && res.success) {
          setRegisteredEmail(formData.email.trim());
          setSubmittedStatus('CUSTOMER_VERIFY_SENT');
          try { confetti({ particleCount: 70, spread: 60 }); } catch {}
          return;
        }

        if (res && res.success === false) {
          setGeneralError(res.message || 'Registration failed.');
          return;
        }
      }

      // Customer Google Registration OR Partner Registration
      if (role === 'customer' && isGoogleLinked) {
        const customerPayload = {
          accessToken: googleProfile?.accessToken,
          idToken: googleProfile?.idToken,
          email: formData.email.trim(),
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          role: 'customer',
          mode: 'signup'
        };

        const res = await api.googleAuth(customerPayload);
        setLoading(false);

        if (res && res.success && res.user) {
          if (res.token) {
            storeTokens(res.token, res.refreshToken);
          }
          login(res.user.username, res.user.role, res.user, res.token);
          try { confetti({ particleCount: 80, spread: 70 }); } catch {}
          showToast('success', `Welcome to Nearby, ${res.user.fullName || res.user.username}! Your account is registered.`, 'Registration Complete ✓');
          navigate('/customer');
          return;
        }

        if (res && res.success === false) {
          setGeneralError(res.message || 'Google registration failed.');
          return;
        }
      }

      // Partner Registration (Google Authenticated)
      if (role === 'agent' || role === 'shop') {
        const partnerPayload = {
          idToken: googleProfile?.idToken,
          accessToken: googleProfile?.accessToken,
          email: formData.email,
          fullName: formData.fullName,
          phone: formData.phone,
          role,
          mode: 'signup',
          details: {
            phone: formData.phone,
            ...(role === 'agent' ? {
              vehicleNo: formData.vehicleNo,
              vehicleModel: 'Two Wheeler',
              dlNumber: formData.dlNumber || formData.insuranceNo,
              emergencyContact: formData.emergencyContact || formData.phone,
              dlDocument: formData.dlDocument,
              idDocument: formData.govIdDocument
            } : {}),
            ...(role === 'shop' ? {
              shopName: formData.shopName,
              shopCategory: formData.shopCategory || 'Groceries & Daily Essentials',
              shopAddress: formData.shopAddress || 'Local Market Area',
              phone: formData.phone,
              gstin: formData.gstin || undefined,
              fssaiNumber: formData.fssaiNumber || undefined,
              location: formData.location || { lat: 13.0827, lng: 80.2707 },
              shopPhotoDocument: formData.shopPhotoDocument,
              ownerIdDocument: formData.ownerIdDocument
            } : {})
          }
        };

        const res = await api.googleAuth(partnerPayload);
        setLoading(false);

        if (res && res.success === false) {
          setGeneralError(res.message || 'Partner registration failed.');
          return;
        }

        setRegisteredEmail(formData.email);
        setSubmittedStatus('PARTNER_PENDING');
        try { confetti({ particleCount: 70, spread: 60 }); } catch {}
        return;
      }
    } catch (err) {
      setLoading(false);
      setGeneralError(err?.message || 'Network error. Please try again.');
    }
  };

  const getRoleTheme = () => {
    switch (role) {
      case 'agent':
        return {
          icon: <Bike className="w-5 h-5 text-cyan-500" />,
          title: 'Join as Delivery Partner',
          subtitle: 'Earn per delivery, flexible hours, and instant daily settlements',
        };
      case 'shop':
        return {
          icon: <Store className="w-5 h-5 text-cyan-500" />,
          title: 'Register Your Shop',
          subtitle: 'Dispatch orders to local customers with zero commission markup',
        };
      case 'customer':
      default:
        return {
          icon: <Package className="w-5 h-5 text-cyan-500" />,
          title: 'Create Customer Account',
          subtitle: 'Send parcels, run errands, and track deliveries across the city',
        };
    }
  };

  const currentTheme = getRoleTheme();

  // Screen 1: Customer Verification Sent
  if (submittedStatus === 'CUSTOMER_VERIFY_SENT') {
    return (
      <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
        <div className="max-w-md w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 border border-slate-200 dark:border-[#2E3340] shadow-xl text-center">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-2">
            Verification Email Sent!
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            We have sent an activation link to <strong className="text-cyan-500">{registeredEmail}</strong>. Please check your inbox and click the link to activate your account.
          </p>
          <div className="p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/40 text-left mb-6 text-xs text-cyan-800 dark:text-cyan-300">
            <p className="font-bold mb-1">Didn't receive the email?</p>
            <p className="text-[11px] opacity-80">Check your spam folder or wait 2 minutes. The link is valid for 24 hours.</p>
          </div>
          <Link
            to={`/auth/login?role=customer`}
            className="w-full inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-cyan-glow transition-all"
          >
            <span>Proceed to Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // Screen 2: Partner Application Under Review
  if (submittedStatus === 'PARTNER_PENDING') {
    return (
      <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
        <div className="max-w-md w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 border border-slate-200 dark:border-[#2E3340] shadow-xl text-center">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-2">
            Application Under Review
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            Thank you for applying as a {role === 'agent' ? 'Delivery Partner' : 'Shop Merchant'}! Your KYC documents and details have been submitted to Ops Admin for review.
          </p>
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-left mb-6 text-xs text-amber-800 dark:text-amber-300">
            <p className="font-bold mb-1">What happens next?</p>
            <p className="text-[11px] opacity-80">Our operations team will verify your uploaded vehicle & identity documents within 24 hours. You will receive an email notification once approved.</p>
          </div>
          <Link
            to={`/auth/login?role=${role}`}
            className="w-full inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-cyan-glow transition-all"
          >
            <span>Go to Partner Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-[#E2E8F0] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      {/* Top back button & Theme Toggle */}
      <div className="max-w-lg w-full mx-auto mb-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1F222B] dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-cyan-400 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-cyan-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>

      <div className="max-w-lg w-full mx-auto bg-white dark:bg-[#1F222B] rounded-3xl p-8 border border-slate-200 dark:border-[#2E3340] shadow-xl transition-colors">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-3 shadow-sm">
            {currentTheme.icon}
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            {currentTheme.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{currentTheme.subtitle}</p>
        </div>

        {/* Role Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-50 dark:bg-[#12141A] rounded-xl border border-slate-200 dark:border-[#2E3340] mb-6 text-center text-xs font-bold">
          <button
            type="button"
            onClick={() => { setRole('customer'); setFieldErrors({}); setGeneralError(''); }}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              role === 'customer'
                ? 'bg-cyan-500 text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Customer
          </button>
          <button
            type="button"
            onClick={() => { setRole('agent'); setFieldErrors({}); setGeneralError(''); }}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              role === 'agent'
                ? 'bg-cyan-500 text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Delivery Agent
          </button>
          <button
            type="button"
            onClick={() => { setRole('shop'); setFieldErrors({}); setGeneralError(''); }}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              role === 'shop'
                ? 'bg-cyan-500 text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Shop Merchant
          </button>
        </div>

        {/* General Error Banner */}
        {generalError && (
          <div className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">{generalError}</div>
          </div>
        )}

        {/* Google Connected Badge */}
        {isGoogleLinked && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-500" />
              <div>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Google Identity Connected</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{googleProfile?.email}</p>
              </div>
            </div>
            <span className="text-[10px] uppercase font-bold text-emerald-600 bg-emerald-100 dark:bg-emerald-900/50 px-2.5 py-1 rounded-full">
              Verified ✓
            </span>
          </div>
        )}

        {/* Google OAuth Quick Sign-Up */}
        {!isGoogleLinked && (
          <div className="mb-5 space-y-4">
            <GoogleSignInButton role={role} mode="signup" onSuccess={handleGoogleSuccess} />
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200 dark:border-[#2E3340]" />
              <span className="bg-white dark:bg-[#1F222B] px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 absolute">
                or register with credentials
              </span>
            </div>
          </div>
        )}

        {/* Registration Form: Enabled if Customer OR Partner with Google Linked */}
        {(role === 'customer' || isGoogleLinked) && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all ${
                    fieldErrors.fullName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                  }`}
                />
              </div>
              {fieldErrors.fullName && <p className="mt-1 text-xs text-rose-500">{fieldErrors.fullName}</p>}
            </div>

            {/* Email Field (Disabled if Google linked) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isGoogleLinked}
                  placeholder="e.g. rahul@example.com"
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all disabled:opacity-70 ${
                    fieldErrors.email ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                  }`}
                />
              </div>
              {fieldErrors.email && <p className="mt-1 text-xs text-rose-500">{fieldErrors.email}</p>}
            </div>

            {/* Username (Only for non-Google customer) */}
            {!isGoogleLinked && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Username <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Choose a username"
                    className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all ${
                      fieldErrors.username ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                    }`}
                  />
                </div>
                {fieldErrors.username && <p className="mt-1 text-xs text-rose-500">{fieldErrors.username}</p>}
              </div>
            )}

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all ${
                    fieldErrors.phone ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                  }`}
                />
              </div>
              {fieldErrors.phone && <p className="mt-1 text-xs text-rose-500">{fieldErrors.phone}</p>}
            </div>

            {/* Password Fields (Only for non-Google sign-ups) */}
            {!isGoogleLinked && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Min 8 characters"
                      className={`w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all ${
                        fieldErrors.password ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {fieldErrors.password && <p className="mt-1 text-xs text-rose-500">{fieldErrors.password}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Repeat password"
                      className={`w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden transition-all ${
                        fieldErrors.confirmPassword ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-rose-500">{fieldErrors.confirmPassword}</p>}
                </div>
              </div>
            )}

            {/* Agent Specific Fields */}
            {role === 'agent' && (
              <div className="pt-4 border-t border-slate-100 dark:border-[#2E3340] space-y-4">
                <h4 className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                  Vehicle & License Verification
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Vehicle Reg Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="vehicleNo"
                      value={formData.vehicleNo}
                      onChange={handleChange}
                      placeholder="e.g. KA 04 EQ 4819"
                      className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                        fieldErrors.vehicleNo ? 'border-rose-400' : 'border-slate-200 dark:border-[#2E3340]'
                      }`}
                    />
                    {fieldErrors.vehicleNo && <p className="mt-1 text-xs text-rose-500">{fieldErrors.vehicleNo}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Insurance Policy No <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="insuranceNo"
                      value={formData.insuranceNo}
                      onChange={handleChange}
                      placeholder="e.g. POL-98402-2026"
                      className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                        fieldErrors.insuranceNo ? 'border-rose-400' : 'border-slate-200 dark:border-[#2E3340]'
                      }`}
                    />
                    {fieldErrors.insuranceNo && <p className="mt-1 text-xs text-rose-500">{fieldErrors.insuranceNo}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Emergency Contact Phone <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="tel"
                      name="emergencyContact"
                      value={formData.emergencyContact}
                      onChange={handleChange}
                      placeholder="Defaults to your mobile number"
                      className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                        fieldErrors.emergencyContact ? 'border-rose-400' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                      }`}
                    />
                    {fieldErrors.emergencyContact && <p className="mt-1 text-xs text-rose-500">{fieldErrors.emergencyContact}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Driving License Proof <span className="text-rose-500">*</span>
                    </label>
                    <label className="cursor-pointer border-2 border-dashed border-slate-200 dark:border-[#2E3340] hover:border-cyan-500 rounded-xl p-3 flex flex-col items-center justify-center text-center transition-all bg-slate-50 dark:bg-[#12141A]">
                      <UploadCloud className="w-5 h-5 text-cyan-500 mb-1" />
                      <span className="text-[11px] text-slate-500">
                        {uploadingDoc['dlDocument'] ? 'Uploading...' : formData.dlDocument ? '✓ Document Uploaded' : 'Upload Driving License'}
                      </span>
                      <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload('dlDocument', e)} className="hidden" />
                    </label>
                    {fieldErrors.dlDocument && <p className="mt-1 text-xs text-rose-500">{fieldErrors.dlDocument}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Govt ID (Aadhaar / PAN) <span className="text-rose-500">*</span>
                    </label>
                    <label className="cursor-pointer border-2 border-dashed border-slate-200 dark:border-[#2E3340] hover:border-cyan-500 rounded-xl p-3 flex flex-col items-center justify-center text-center transition-all bg-slate-50 dark:bg-[#12141A]">
                      <UploadCloud className="w-5 h-5 text-cyan-500 mb-1" />
                      <span className="text-[11px] text-slate-500">
                        {uploadingDoc['govIdDocument'] ? 'Uploading...' : formData.govIdDocument ? '✓ Document Uploaded' : 'Upload Aadhaar / PAN'}
                      </span>
                      <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload('govIdDocument', e)} className="hidden" />
                    </label>
                    {fieldErrors.govIdDocument && <p className="mt-1 text-xs text-rose-500">{fieldErrors.govIdDocument}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Shop Specific Fields */}
            {role === 'shop' && (
              <div className="pt-4 border-t border-slate-100 dark:border-[#2E3340] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                    Storefront & Merchant Details
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">* Required fields</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Shop / Business Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="shopName"
                      value={formData.shopName}
                      onChange={handleChange}
                      placeholder="e.g. Sri Krishna Organics"
                      className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                        fieldErrors.shopName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                      }`}
                    />
                    {fieldErrors.shopName && <p className="mt-1 text-xs text-rose-500">{fieldErrors.shopName}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                      Shop Category
                    </label>
                    <select
                      name="shopCategory"
                      value={formData.shopCategory}
                      onChange={handleChange}
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden"
                    >
                      <option>Groceries & Daily Essentials</option>
                      <option>Fresh Produce & Fruits</option>
                      <option>Pharmacy & Healthcare</option>
                      <option>Stationery & Books</option>
                      <option>Bakery & Snacks</option>
                      <option>Electronics & Hardware</option>
                    </select>
                  </div>
                </div>

                {/* Physical Shop Address */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                      Physical Shop Address <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.geolocation) {
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                              setFormData((prev) => ({
                                ...prev,
                                location: coords,
                                shopAddress: prev.shopAddress || `Near GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                              }));
                              if (fieldErrors.shopAddress) {
                                setFieldErrors((prev) => ({ ...prev, shopAddress: undefined }));
                              }
                              showToast('success', 'Current GPS location tagged!', 'Location Tagged');
                            },
                            () => {
                              showToast('info', 'Please type your shop address manually.', 'GPS Unavailable');
                            }
                          );
                        }
                      }}
                      className="text-[10px] text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" /> Auto-tag Current GPS
                    </button>
                  </div>
                  <input
                    type="text"
                    name="shopAddress"
                    value={formData.shopAddress}
                    onChange={handleChange}
                    placeholder="e.g. 14, Main Road, Near Bus Stand, Chennai - 600028"
                    className={`w-full px-3 py-2.5 bg-slate-50 dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                      fieldErrors.shopAddress ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                    }`}
                  />
                  {fieldErrors.shopAddress && <p className="mt-1 text-xs text-rose-500">{fieldErrors.shopAddress}</p>}
                </div>

                {/* Tax & License Numbers: GSTIN & FSSAI */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#161821] border border-slate-200/80 dark:border-[#2E3340] space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Tax & License Identification <span className="text-rose-500">* (At least one required)</span>
                    </p>
                    <span className="text-[10px] text-slate-400">15-char GSTIN or 14-digit FSSAI</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase">
                          GSTIN Number
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, gstin: '33AAAAA0000A1Z5' }));
                            setFieldErrors((prev) => ({ ...prev, gstin: undefined, fssaiNumber: undefined }));
                          }}
                          className="text-[10px] text-cyan-600 dark:text-cyan-400 hover:underline font-semibold cursor-pointer"
                        >
                          Use Sample GSTIN
                        </button>
                      </div>
                      <input
                        type="text"
                        name="gstin"
                        value={formData.gstin}
                        onChange={handleChange}
                        maxLength={15}
                        placeholder="e.g. 33AAAAA0000A1Z5"
                        className={`w-full px-3 py-2 bg-white dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 uppercase focus:outline-hidden ${
                          fieldErrors.gstin ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                        }`}
                      />
                      {fieldErrors.gstin && <p className="mt-1 text-[11px] text-rose-500">{fieldErrors.gstin}</p>}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase">
                          FSSAI License (14 Digits)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, fssaiNumber: '12423008000123' }));
                            setFieldErrors((prev) => ({ ...prev, gstin: undefined, fssaiNumber: undefined }));
                          }}
                          className="text-[10px] text-cyan-600 dark:text-cyan-400 hover:underline font-semibold cursor-pointer"
                        >
                          Use Sample FSSAI
                        </button>
                      </div>
                      <input
                        type="text"
                        name="fssaiNumber"
                        value={formData.fssaiNumber}
                        onChange={handleChange}
                        maxLength={14}
                        placeholder="e.g. 12423008000123"
                        className={`w-full px-3 py-2 bg-white dark:bg-[#12141A] border rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden ${
                          fieldErrors.fssaiNumber ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 dark:border-[#2E3340] focus:border-cyan-500'
                        }`}
                      />
                      {fieldErrors.fssaiNumber && <p className="mt-1 text-[11px] text-rose-500">{fieldErrors.fssaiNumber}</p>}
                    </div>
                  </div>
                </div>

                {/* KYC Documents (Storefront & Owner ID) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                      KYC Documents <span className="text-slate-400 font-normal lowercase">(optional for signup, can be uploaded now or during Admin review)</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Storefront Photo
                      </span>
                      <label className="cursor-pointer border-2 border-dashed border-slate-200 dark:border-[#2E3340] hover:border-cyan-500 rounded-xl p-3 flex flex-col items-center justify-center text-center transition-all bg-slate-50 dark:bg-[#12141A]">
                        <UploadCloud className="w-5 h-5 text-cyan-500 mb-1" />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                          {uploadingDoc['shopPhotoDocument'] ? 'Uploading photo...' : formData.shopPhotoDocument ? '✓ Store Photo Uploaded' : 'Upload Store Photo'}
                        </span>
                        <input type="file" accept="image/*" onChange={(e) => handleFileUpload('shopPhotoDocument', e)} className="hidden" />
                      </label>
                      {fieldErrors.shopPhotoDocument && <p className="mt-1 text-xs text-rose-500">{fieldErrors.shopPhotoDocument}</p>}
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Owner ID Proof
                      </span>
                      <label className="cursor-pointer border-2 border-dashed border-slate-200 dark:border-[#2E3340] hover:border-cyan-500 rounded-xl p-3 flex flex-col items-center justify-center text-center transition-all bg-slate-50 dark:bg-[#12141A]">
                        <UploadCloud className="w-5 h-5 text-cyan-500 mb-1" />
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                          {uploadingDoc['ownerIdDocument'] ? 'Uploading ID...' : formData.ownerIdDocument ? '✓ Owner ID Uploaded' : 'Upload Aadhaar / PAN'}
                        </span>
                        <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload('ownerIdDocument', e)} className="hidden" />
                      </label>
                      {fieldErrors.ownerIdDocument && <p className="mt-1 text-xs text-rose-500">{fieldErrors.ownerIdDocument}</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl shadow-cyan-glow flex items-center justify-center gap-2 transition-all cursor-pointer mt-6 text-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing registration...</span>
                </>
              ) : (
                <>
                  <span>
                    {isGoogleLinked
                      ? (role === 'customer' ? 'Complete Registration & Enter Dashboard' : `Submit ${role === 'agent' ? 'Partner' : 'Merchant'} Application`)
                      : (role === 'customer' ? 'Create Customer Account' : `Submit ${role === 'agent' ? 'Partner' : 'Merchant'} Application`)}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-[#2E3340] pt-4">
          Already have an account?{' '}
          <Link
            to={`/auth/login?role=${role}`}
            className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
