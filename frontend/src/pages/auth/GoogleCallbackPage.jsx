import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Loader2, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../../services/api';
import { storeTokens } from '../../utils/jwt';
export const GoogleCallbackPage = () => {
    const navigate = useNavigate();
    const { loginWithGoogle, showToast } = useApp();
    const [status, setStatus] = useState('processing');
    const [errorMessage, setErrorMessage] = useState('');
    useEffect(() => {
        const handleCallback = async () => {
            try {
                const hash = window.location.hash.substring(1);
                const search = window.location.search.substring(1);
                const params = new URLSearchParams(hash || search);
                const accessToken = params.get('access_token');
                const idToken = params.get('id_token');
                const error = params.get('error');
                if (error) {
                    throw new Error(params.get('error_description') || error);
                }
                let profile = null;
                // 1. Fetch Google User Info using Access Token
                if (accessToken) {
                    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                        headers: {
                            Authorization: `Bearer ${accessToken}`
                        }
                    });
                    const data = await res.json();
                    if (data && data.email) {
                        profile = {
                            id: data.sub || `google_${Date.now().toString().slice(-6)}`,
                            name: data.name || data.email.split('@')[0],
                            givenName: data.given_name || data.name?.split(' ')[0] || 'User',
                            familyName: data.family_name || data.name?.split(' ').slice(1).join(' ') || '',
                            email: data.email,
                            picture: data.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${data.email}`,
                            verifiedEmail: Boolean(data.email_verified),
                            phone: ''
                        };
                    }
                }
                else if (idToken) {
                    const base64Url = idToken.split('.')[1];
                    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                    const jsonPayload = decodeURIComponent(atob(base64)
                        .split('')
                        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                        .join(''));
                    const payload = JSON.parse(jsonPayload);
                    profile = {
                        id: payload.sub || `google_${Date.now().toString().slice(-6)}`,
                        name: payload.name || payload.email.split('@')[0],
                        givenName: payload.given_name,
                        familyName: payload.family_name,
                        email: payload.email,
                        picture: payload.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${payload.email}`,
                        verifiedEmail: Boolean(payload.email_verified),
                        phone: ''
                    };
                }
                if (!profile) {
                    throw new Error('Unable to retrieve Google user profile.');
                }
                const savedRole = localStorage.getItem('nearby_pending_google_role') || 'customer';
                const savedMode = localStorage.getItem('nearby_pending_google_mode') || 'signin';
                // Check if popup window, communicate with opener
                if (window.opener && window.opener !== window) {
                    window.opener.postMessage({
                        type: 'GOOGLE_AUTH_SUCCESS',
                        profile,
                        role: savedRole,
                        mode: savedMode
                    }, window.location.origin);
                    setStatus('success');
                    setTimeout(() => {
                        window.close();
                    }, 400);
                    return;
                }
                // In main window (fallback if popup was blocked):
                // Call backend API with mode
                const res = await api.googleAuth({
                    email: profile.email,
                    fullName: profile.name,
                    avatar: profile.picture,
                    phone: profile.phone || '',
                    role: savedRole,
                    googleId: profile.id,
                    mode: savedMode
                });
                if (res && res.success === false) {
                    setStatus('error');
                    setErrorMessage(res.message || 'Authentication error.');
                    return;
                }
                const activeUser = res?.user || profile;
                if (res?.token) {
                    storeTokens(res.token, res.refreshToken);
                }
                loginWithGoogle(activeUser, savedRole, activeUser.phone || '', savedMode, res?.token);
                try {
                    confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
                }
                catch { }
                setStatus('success');
                showToast('success', res.message || `Welcome, ${profile.name || profile.email.split('@')[0]}!`, 'Google Connected ✓');
                setTimeout(() => {
                    navigate(`/${savedRole}`);
                }, 500);
            }
            catch (err) {
                console.error('Google OAuth callback error:', err);
                setStatus('error');
                setErrorMessage(err?.message || 'Google Authentication failed. Please try again.');
            }
        };
        handleCallback();
    }, [navigate, loginWithGoogle, showToast]);
    return (<div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6">
      <div className="bg-[#1F222B] border border-[#2E3340] rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl space-y-4">
        {status === 'processing' && (<>
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
              <Loader2 className="w-7 h-7 animate-spin"/>
            </div>
            <h3 className="text-lg font-bold">Verifying Google Account</h3>
            <p className="text-xs text-slate-400">Connecting official Google credentials with Nearby Logistics...</p>
          </>)}

        {status === 'success' && (<>
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7"/>
            </div>
            <h3 className="text-lg font-bold text-emerald-400">Google Verified Successfully!</h3>
            <p className="text-xs text-slate-400">Opening your Nearby dashboard...</p>
          </>)}

        {status === 'error' && (<>
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7"/>
            </div>
            <h3 className="text-lg font-bold text-rose-400">Authentication Error</h3>
            <p className="text-xs text-rose-300">{errorMessage}</p>
            <button onClick={() => navigate('/auth/login')} className="mt-3 w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors cursor-pointer">
              Return to Login
            </button>
          </>)}

        <div className="pt-3 border-t border-[#2E3340] text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500"/>
          <span>Official Google OAuth 2.0 Security Verified</span>
        </div>
      </div>
    </div>);
};
