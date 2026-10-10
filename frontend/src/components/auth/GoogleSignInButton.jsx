import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { storeTokens } from '../../utils/jwt';

export const GoogleSignInButton = ({ role = 'customer', mode = 'signin', className = '', onSuccess }) => {
    const { login, showToast } = useApp();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);

    const handleGoogleOAuth = async () => {
        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
        const targetRole = ['customer', 'agent', 'shop', 'admin'].includes(role) ? role : 'customer';

        if (!clientId) {
            showToast('error', 'Google Client ID is missing in frontend/.env configuration.', 'Configuration Error');
            return;
        }

        // Check if Google Identity Services script is loaded
        if (!window.google?.accounts?.oauth2) {
            showToast('info', 'Connecting to Google Authentication Services... Please wait.', 'Google Connecting');
            let attempts = 0;
            const checkInterval = setInterval(() => {
                attempts++;
                if (window.google?.accounts?.oauth2) {
                    clearInterval(checkInterval);
                    triggerGooglePopup(targetRole, clientId);
                } else if (attempts > 10) {
                    clearInterval(checkInterval);
                    showToast('error', 'Unable to reach Google OAuth service. Please ensure accounts.google.com is accessible.', 'Connection Timeout');
                }
            }, 300);
            return;
        }

        triggerGooglePopup(targetRole, clientId);
    };

    const triggerGooglePopup = (targetRole, clientId) => {
        setLoading(true);

        try {
            const tokenClient = window.google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: 'email profile openid',
                prompt: '',
                callback: async (tokenResponse) => {
                    if (tokenResponse.error) {
                        setLoading(false);
                        if (tokenResponse.error === 'popup_closed_by_user') {
                            return;
                        }
                        showToast('error', tokenResponse.error_description || tokenResponse.error, 'Google Auth Error');
                        return;
                    }

                    // In Signup mode with onSuccess callback: prefill form and require necessary details (e.g. phone)
                    if (mode === 'signup' && onSuccess) {
                        try {
                            const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                                headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
                            });
                            const profile = await userInfoRes.json();
                            setLoading(false);
                            onSuccess({ ...profile, accessToken: tokenResponse.access_token });
                            return;
                        } catch (profileErr) {
                            console.error('Failed to retrieve Google profile:', profileErr);
                        }
                    }

                    // In Signin mode: authenticate against backend
                    try {
                        const res = await api.googleAuth({
                            accessToken: tokenResponse.access_token,
                            role: targetRole,
                            mode: mode
                        });

                        setLoading(false);

                        // If user not found during sign-in, redirect to registration
                        if (res && res.success === false && res.code === 'USER_NOT_FOUND') {
                            showToast('info', 'No registered account found with this Google email. Redirecting to registration page...', 'Account Not Found ✍️');
                            setTimeout(() => {
                                navigate(`/auth/register?role=${targetRole}&email=${encodeURIComponent(res.email || '')}&name=${encodeURIComponent(res.name || '')}`);
                            }, 1200);
                            return;
                        }

                        // If user has customer account but hasn't registered as agent
                        if (res && res.success === false && res.code === 'AGENT_NOT_REGISTERED') {
                            showToast('info', 'You have a Customer account. Redirecting to complete Delivery Partner registration...', 'Partner Registration Required 🛵');
                            setTimeout(() => {
                                navigate(`/auth/register?role=agent&email=${encodeURIComponent(res.email || '')}&name=${encodeURIComponent(res.name || '')}`);
                            }, 1200);
                            return;
                        }

                        // If partner application is pending verification
                        if (res && res.success === false && res.code === 'AGENT_PENDING_APPROVAL') {
                            showToast('warning', res.message, 'Application Pending Review ⏳');
                            return;
                        }

                        if (res && res.success && res.user) {
                            if (res.token) {
                                storeTokens(res.token, res.refreshToken);
                            }
                            login(res.user.username, res.user.role, res.user, res.token);
                            try {
                                confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
                            } catch {}
                            showToast('success', `Welcome back, ${res.user.fullName || res.user.username}! Signed in with Google.`, 'Google Authenticated ✓');
                            navigate(res.user.role === 'admin' ? '/admin' : `/${res.user.role}`);
                            return;
                        }

                        showToast('error', res?.message || 'Google authentication failed.', 'Auth Failed');
                    } catch (err) {
                        setLoading(false);
                        showToast('error', err?.message || 'Server error while processing Google sign-in.', 'Server Error');
                    }
                }
            });

            tokenClient.requestAccessToken();
        } catch (err) {
            setLoading(false);
            showToast('error', err?.message || 'Failed to open Google login popup.', 'OAuth Error');
        }
    };

    return (
        <button
            type="button"
            onClick={handleGoogleOAuth}
            disabled={loading}
            className={`w-full bg-white hover:bg-slate-50 dark:bg-[#1F222B] dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2E3340] rounded-xl py-2.5 px-4 font-bold text-xs flex items-center justify-center gap-3 shadow-xs hover:border-cyan-500/50 dark:hover:border-cyan-500/50 transition-all cursor-pointer ${className}`}
        >
            {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-cyan-500" />
            ) : (
                /* Official Google 'G' Logo SVG */
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
            )}
            <span>{mode === 'signin' ? 'Sign in with Google' : 'Sign up with Google'}</span>
        </button>
    );
};
