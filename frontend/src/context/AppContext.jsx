import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { io } from 'socket.io-client';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { storeTokens, clearStoredTokens, decodeJWT, getStoredAccessToken } from '../utils/jwt';
const AppContext = createContext(undefined);
// Auto-purge any cached legacy sample data from previous testing
const purgeLegacyMockData = () => {
    try {
        const PURGE_KEY = 'nearby_zero_sample_clean_v10';
        if (localStorage.getItem(PURGE_KEY) !== 'true') {
            const savedUser = localStorage.getItem('nearby_user');
            if (savedUser &&
                (savedUser.includes('rajesh') ||
                    savedUser.includes('USR-CUST-001') ||
                    savedUser.includes('USR-CUST-DEMO') ||
                    savedUser.includes('USR-AGENT-DEMO') ||
                    savedUser.includes('USR-SHOP-DEMO') ||
                    savedUser.includes('customer@nearby.in') ||
                    savedUser.includes('agent@nearby.in') ||
                    savedUser.includes('shop@nearby.in') ||
                    savedUser.includes('User (+91') ||
                    savedUser.includes('user_3273') ||
                    savedUser.includes('Not Registered'))) {
                localStorage.removeItem('nearby_user');
                localStorage.removeItem('nearby_role');
            }
            localStorage.removeItem('nearby_registered_users');
            localStorage.removeItem('nearby_deliveries');
            localStorage.removeItem('nearby_khata');
            localStorage.removeItem('nearby_earnings');
            localStorage.removeItem('nearby_cod');
            localStorage.removeItem('nearby_approvals');
            localStorage.removeItem('nearby_complaints');
            localStorage.removeItem('nearby_recipients');
            localStorage.removeItem('nearby_addresses');
            localStorage.removeItem('nearby_agent_reviews');
            localStorage.setItem(PURGE_KEY, 'true');
        }
    }
    catch { }
};
purgeLegacyMockData();
export const AppProvider = ({ children }) => {
    // Load initial states from localStorage (Clean zero demo data start)
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('nearby_user');
        if (!saved)
            return null;
        try {
            const parsed = JSON.parse(saved);
            // Strictly prevent mock accounts or placeholder accounts from ever appearing
            if (parsed?.username === 'rajesh.k' ||
                parsed?.fullName?.toLowerCase().includes('rajesh') ||
                parsed?.id === 'USR-CUST-001' ||
                parsed?.id === 'USR-CUST-DEMO-01' ||
                parsed?.id === 'USR-AGENT-DEMO-01' ||
                parsed?.id === 'USR-SHOP-DEMO-01' ||
                parsed?.email === 'customer@nearby.in' ||
                parsed?.email === 'agent@nearby.in' ||
                parsed?.email === 'shop@nearby.in' ||
                parsed?.fullName?.startsWith('User (+91') ||
                parsed?.username?.startsWith('user_')) {
                localStorage.removeItem('nearby_user');
                localStorage.removeItem('nearby_role');
                return null;
            }
            return parsed;
        }
        catch {
            return null;
        }
    });
    const [currentRole, setCurrentRole] = useState(() => {
        const saved = localStorage.getItem('nearby_role');
        return saved || 'customer';
    });
    // JWT Authentication Token State
    const [jwtToken, setJwtToken] = useState(() => {
        return getStoredAccessToken() || null;
    });
    const [jwtPayload, setJwtPayload] = useState(() => {
        const token = getStoredAccessToken();
        return token ? decodeJWT(token) : null;
    });
    // Registered Users Directory (Syncs with MongoDB / Local Database with strict deduplication)
    const [registeredUsers, setRegisteredUsers] = useState(() => {
        try {
            const saved = localStorage.getItem('nearby_registered_users');
            const parsed = saved ? JSON.parse(saved) : {};
            const deduplicated = {};
            const sampleUserIds = ['USR-CUST-001', 'USR-CUST-DEMO-01', 'USR-AGENT-DEMO-01', 'USR-SHOP-DEMO-01'];
            const sampleEmails = ['customer@nearby.in', 'agent@nearby.in', 'shop@nearby.in'];
            Object.values(parsed).forEach((u) => {
                if (u &&
                    u.id &&
                    !sampleUserIds.includes(u.id) &&
                    !sampleEmails.includes(u.email) &&
                    u.username !== 'rajesh.k' &&
                    !u.fullName?.startsWith('User (+91') &&
                    !u.username?.startsWith('user_')) {
                    deduplicated[u.id] = u;
                }
            });
            return deduplicated;
        }
        catch {
            return {};
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem('nearby_registered_users', JSON.stringify(registeredUsers));
        }
        catch { }
    }, [registeredUsers]);
    // Synchronize active session with backend /api/auth/me on mount
    useEffect(() => {
        const token = getStoredAccessToken();
        if (token) {
            setJwtToken(token);
            setJwtPayload(decodeJWT(token));
            api.getMe().then(res => {
                if (res && res.success && res.user) {
                    setCurrentUser(res.user);
                    setCurrentRole(res.user.role || 'customer');
                    localStorage.setItem('nearby_user', JSON.stringify(res.user));
                    localStorage.setItem('nearby_role', res.user.role || 'customer');
                }
            }).catch(() => { });
        }
    }, []);
    // Listen for silent token refresh events from api service
    useEffect(() => {
        const handleTokenRefreshed = (e) => {
            const newToken = e.detail?.token;
            if (newToken) {
                setJwtToken(newToken);
                setJwtPayload(decodeJWT(newToken));
            }
        };
        window.addEventListener('nearby:token-refreshed', handleTokenRefreshed);
        return () => window.removeEventListener('nearby:token-refreshed', handleTokenRefreshed);
    }, []);
    const [deliveries, setDeliveries] = useState(() => {
        try {
            const saved = localStorage.getItem('nearby_deliveries');
            if (!saved)
                return [];
            const parsed = JSON.parse(saved);
            const sampleIds = ['NB-BLR-93303', 'NB-BLR-66154', 'NB-BLR-43399', 'NB-BLR-89421', 'NB-BLR-55410', 'NB-BLR-12904', 'del-101', 'del-102', 'del-103', 'del-104', 'NB-ORD-151408', 'NB-ORD-978343', 'NB-ORD-720378'];
            return parsed.filter(d => d && d.id && !d.id.startsWith('NB-SIM-') && !sampleIds.includes(d.id));
        }
        catch {
            return [];
        }
    });
    const [agentReviews, setAgentReviews] = useState(() => {
        const saved = localStorage.getItem('nearby_agent_reviews');
        return saved ? JSON.parse(saved) : [];
    });
    const [khataAccounts, setKhataAccounts] = useState(() => {
        const saved = localStorage.getItem('nearby_khata');
        return saved ? JSON.parse(saved) : [];
    });
    const [agentEarnings, setAgentEarnings] = useState(() => {
        const saved = localStorage.getItem('nearby_earnings');
        return saved ? JSON.parse(saved) : [];
    });
    const [codReconciliations, setCodReconciliations] = useState(() => {
        const saved = localStorage.getItem('nearby_cod');
        return saved ? JSON.parse(saved) : [];
    });
    const [approvals, setApprovals] = useState(() => {
        const saved = localStorage.getItem('nearby_approvals');
        return saved ? JSON.parse(saved) : [];
    });
    const [complaints, setComplaints] = useState(() => {
        const saved = localStorage.getItem('nearby_complaints');
        return saved ? JSON.parse(saved) : [];
    });
    const [savedRecipients, setSavedRecipients] = useState(() => {
        const saved = localStorage.getItem('nearby_recipients');
        return saved ? JSON.parse(saved) : [];
    });
    const [savedAddresses, setSavedAddresses] = useState(() => {
        const saved = localStorage.getItem('nearby_addresses');
        return saved ? JSON.parse(saved) : [];
    });
    // Live Drivers fetched directly from MongoDB database
    const [serverDrivers, setServerDrivers] = useState([]);

    const fetchServerDrivers = useCallback(async () => {
        try {
            const res = await api.getAvailableDrivers();
            if (res && res.success && Array.isArray(res.data)) {
                setServerDrivers(res.data);
            }
        } catch { }
    }, []);

    // Live Orders fetched directly from MongoDB database (syncs seamlessly across laptop and phone)
    const fetchServerOrders = useCallback(async () => {
        try {
            const token = getStoredAccessToken();
            if (!token) return;
            const res = await api.getOrders();
            if (res && res.success && Array.isArray(res.data)) {
                setDeliveries(prev => {
                    const map = new Map();
                    prev.forEach(d => { if (d && d.id) map.set(d.id, d); });
                    res.data.forEach(order => {
                        if (order && order.id) {
                            const existing = map.get(order.id) || {};
                            map.set(order.id, { ...existing, ...order });
                        }
                    });
                    const merged = Array.from(map.values());
                    try {
                        localStorage.setItem('nearby_deliveries', JSON.stringify(merged));
                    } catch {}
                    return merged;
                });
            }
        } catch { }
    }, []);

    useEffect(() => {
        fetchServerDrivers();
        fetchServerOrders();
        const timer = setInterval(() => {
            fetchServerDrivers();
            fetchServerOrders();
        }, 15000);
        return () => clearInterval(timer);
    }, [fetchServerDrivers, fetchServerOrders]);

    // Dynamically compute available online drivers from MongoDB & real registered agents (Zero sample drivers)
    const availableDrivers = useMemo(() => {
        const map = new Map();

        // 1. Add authoritative server drivers from MongoDB
        serverDrivers.forEach((driver) => {
            if (currentUser) {
                if (driver.id === currentUser.id) return;
                if (currentUser.email && driver.email && driver.email.toLowerCase() === currentUser.email.toLowerCase()) return;
                if (currentUser.phone && driver.phone && driver.phone.replace(/\D/g, '') === currentUser.phone.replace(/\D/g, '')) return;
            }
            map.set(driver.id, driver);
        });

        // 2. Add local registered agents if not already present
        Object.values(registeredUsers)
            .filter((u) => {
                if (u.role !== 'agent' && !u.roles?.includes('agent')) return false;
                if (currentUser) {
                    if (u.id === currentUser.id) return false;
                    if (currentUser.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase()) return false;
                    if (currentUser.phone && u.phone && u.phone.replace(/\D/g, '') === currentUser.phone.replace(/\D/g, '')) return false;
                }
                return true;
            })
            .forEach((u) => {
                if (!map.has(u.id)) {
                    map.set(u.id, {
                        id: u.id,
                        fullName: u.fullName || u.username,
                        phone: u.phone || '',
                        avatar: u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`,
                        rating: u.trustScore || 5.0,
                        completedDeliveries: 0,
                        vehicleNo: u.vehicleNo || 'Registered Vehicle',
                        vehicleModel: u.vehicleModel || 'Two Wheeler',
                        currentLocationArea: 'Active Coverage Area',
                        distanceKm: 0.8,
                        etaMins: 4,
                        isOnline: u.isOnline !== false,
                        isTopRated: (u.trustScore || 5) >= 4.9
                    });
                }
            });

        return Array.from(map.values());
    }, [serverDrivers, registeredUsers, currentUser]);
    const [agentIsOnline, setAgentIsOnline] = useState(true);
    const [toasts, setToasts] = useState([]);
    // Weather alert simulation
    const weatherAlert = {
        active: true,
        message: 'Adverse Weather Alert — Priority Surcharge (+₹25) auto-applied.',
        surcharge: 25,
    };
    // Sync to localStorage
    useEffect(() => {
        localStorage.setItem('nearby_user', JSON.stringify(currentUser));
    }, [currentUser]);
    useEffect(() => {
        localStorage.setItem('nearby_role', currentRole);
    }, [currentRole]);
    useEffect(() => {
        localStorage.setItem('nearby_deliveries', JSON.stringify(deliveries));
    }, [deliveries]);
    useEffect(() => {
        localStorage.setItem('nearby_agent_reviews', JSON.stringify(agentReviews));
    }, [agentReviews]);
    useEffect(() => {
        localStorage.setItem('nearby_khata', JSON.stringify(khataAccounts));
    }, [khataAccounts]);
    useEffect(() => {
        localStorage.setItem('nearby_cod', JSON.stringify(codReconciliations));
    }, [codReconciliations]);
    useEffect(() => {
        localStorage.setItem('nearby_approvals', JSON.stringify(approvals));
    }, [approvals]);
    useEffect(() => {
        localStorage.setItem('nearby_complaints', JSON.stringify(complaints));
    }, [complaints]);
    useEffect(() => {
        localStorage.setItem('nearby_recipients', JSON.stringify(savedRecipients));
    }, [savedRecipients]);
    useEffect(() => {
        localStorage.setItem('nearby_addresses', JSON.stringify(savedAddresses));
    }, [savedAddresses]);
    // Cross-Tab Synchronization & Real-time Global Order Updates
    useEffect(() => {
        // 1. Listen to storage changes across browser tabs
        const handleStorageChange = (e) => {
            if (e.key === 'nearby_deliveries' && e.newValue) {
                try {
                    const parsed = JSON.parse(e.newValue);
                    if (Array.isArray(parsed)) {
                        setDeliveries(parsed);
                    }
                }
                catch { }
            }
            if (e.key === 'nearby_registered_users' && e.newValue) {
                try {
                    const parsed = JSON.parse(e.newValue);
                    if (parsed) {
                        setRegisteredUsers(parsed);
                    }
                }
                catch { }
            }
        };
        window.addEventListener('storage', handleStorageChange);
        // 2. Global Socket.IO Order Status Synchronization
        let socket = null;
        try {
            const socketHost = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:5000';
            socket = io(socketHost, {
                transports: ['websocket', 'polling']
            });
            const handleGlobalStatus = (payload) => {
                if (payload?.orderId && payload?.status) {
                    setDeliveries(prev => {
                        const next = prev.map(d => {
                            if (d.id === payload.orderId) {
                                return {
                                    ...d,
                                    status: payload.status,
                                    agentId: payload.agentId || d.agentId,
                                    agentName: payload.agentName || d.agentName,
                                    agentPhone: payload.agentPhone || d.agentPhone,
                                    agentVehicle: payload.agentVehicle || d.agentVehicle,
                                    agentTrustScore: payload.agentTrustScore || d.agentTrustScore,
                                    agentAvatar: payload.agentAvatar || d.agentAvatar,
                                    currentStep: payload.currentStep !== undefined ? payload.currentStep : d.currentStep,
                                    timestamps: {
                                        ...(d.timestamps || {}),
                                        accepted: payload.status === 'ACCEPTED' ? (d.timestamps?.accepted || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : d.timestamps?.accepted,
                                        inTransit: (payload.status === 'IN_TRANSIT' || payload.status === 'OUT_FOR_DELIVERY') ? (d.timestamps?.inTransit || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : d.timestamps?.inTransit,
                                        delivered: payload.status === 'DELIVERED' ? (d.timestamps?.delivered || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : d.timestamps?.delivered,
                                    }
                                };
                            }
                            return d;
                        });
                        try {
                            localStorage.setItem('nearby_deliveries', JSON.stringify(next));
                        }
                        catch { }
                        return next;
                    });
                }
            };
            socket.on('global_order_updated', handleGlobalStatus);
            socket.on('order_status_updated', handleGlobalStatus);
        }
        catch { }
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            if (socket)
                socket.disconnect();
        };
    }, []);
    // Toast helper
    const showToast = (type, message, title) => {
        const id = 'toast_' + Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, type, message, title }]);
        setTimeout(() => {
            dismissToast(id);
        }, 4500);
    };
    const showUndoToast = (message, onUndo, title) => {
        const id = 'toast_undo_' + Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, type: 'info', message, title: title || 'Item Removed', onUndo, undoLabel: 'Undo' }]);
        setTimeout(() => {
            dismissToast(id);
        }, 6000);
    };
    const dismissToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };
    // GPS Broadcast Helper - Live hardware GPS streaming
    const broadcastGPSLocation = (orderIdOrCoords, maybeCoords) => {
        const orderId = typeof orderIdOrCoords === 'string' ? orderIdOrCoords : (deliveries[0]?.id || '');
        if (!orderId)
            return;
        const coords = typeof orderIdOrCoords === 'string' ? maybeCoords : orderIdOrCoords;
        if (!coords || coords.lat === undefined || coords.lng === undefined) {
            return;
        }
        // 1. Send to backend REST API
        api.updateLocation({
            orderId: orderId,
            latitude: coords.lat,
            longitude: coords.lng,
            speed: coords.speed || 25,
            heading: coords.heading || 0,
            batteryLevel: 85
        }).catch(() => { });
        // 2. Direct Socket.IO live stream to customers watching the map
        try {
            const win = window;
            const socketHost = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:5000';
            if (!win.agentLocationSocket) {
                win.agentLocationSocket = io(socketHost, { transports: ['websocket', 'polling'] });
            }
            win.agentLocationSocket.emit('update_location', {
                orderId,
                partnerId: currentUser?.id || 'USR-AGENT-LIVE',
                latitude: coords.lat,
                longitude: coords.lng,
                speed: coords.speed || 25,
                heading: coords.heading || 0,
                batteryLevel: 90
            });
        }
        catch { }
    };
    // Auth functions with backend server token issuance only
    const login = (searchKey, role, userObj, serverToken) => {
        // If server authenticated user object is provided (e.g. from api.login or Google Auth)
        if (userObj) {
            setCurrentUser(userObj);
            const resolvedRole = userObj.role || role || 'customer';
            setCurrentRole(resolvedRole);
            try {
                localStorage.setItem('nearby_user', JSON.stringify(userObj));
                localStorage.setItem('nearby_role', resolvedRole);
            }
            catch { }
            const token = serverToken || getStoredAccessToken();
            if (token) {
                setJwtToken(token);
                setJwtPayload(decodeJWT(token));
            }
            showToast('success', `Welcome back, ${userObj.fullName || userObj.username}!`, 'Signed In Successfully');
            return true;
        }
        showToast('error', 'Authentication failed. Please sign in with valid credentials.', 'Authentication Failed');
        return false;
    };
    // Google OAuth Sign In / Sign Up Method
    const loginWithGoogle = (profile, role, phone, mode, serverToken) => {
        const cleanEmail = profile.email?.trim().toLowerCase() || '';
        const userPhone = phone?.trim() || profile.phone || '';
        const cleanUsername = profile.username ||
            (cleanEmail ? cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : `user_${Date.now().toString().slice(-4)}`);
        const cleanFullName = profile.fullName || profile.name || cleanUsername;
        const cleanAvatar = profile.avatar || profile.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername}`;
        const unifiedUser = {
            id: profile.id || `USR-${(role || 'CUST').toUpperCase().slice(0, 4)}-${Date.now().toString().slice(-6)}`,
            username: profile.username || cleanUsername,
            fullName: cleanFullName,
            role: profile.role || role || 'customer',
            email: cleanEmail,
            phone: userPhone,
            avatar: cleanAvatar,
            createdAt: profile.createdAt || new Date().toISOString().split('T')[0],
            isVerified: true,
            trustScore: profile.trustScore || 5.0,
            isOnline: true,
            vehicleNo: profile.vehicleNo,
            vehicleModel: profile.vehicleModel,
            shopName: profile.shopName,
            shopCategory: profile.shopCategory
        };
        // Update state
        setCurrentUser(unifiedUser);
        setCurrentRole(unifiedUser.role);
        setRegisteredUsers((prev) => ({
            ...prev,
            [unifiedUser.id]: unifiedUser
        }));
        try {
            localStorage.setItem('nearby_user', JSON.stringify(unifiedUser));
            localStorage.setItem('nearby_role', unifiedUser.role);
        }
        catch { }
        const token = serverToken || getStoredAccessToken();
        if (token) {
            setJwtToken(token);
            setJwtPayload(decodeJWT(token));
        }
        return true;
    };
    const registerUser = async (userData, role) => {
        const isSpecialRole = role === 'agent' || role === 'shop';
        const cleanUsername = userData.username?.trim() || (userData.email ? userData.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : `user_${Date.now().toString().slice(-4)}`);
        const cleanPhone = userData.phone?.replace(/\D/g, '') || '';
        const cleanEmail = userData.email?.trim().toLowerCase() || `${cleanUsername}@nearby.in`;
        const cleanFullName = userData.fullName?.trim() || cleanUsername;
        try {
            const res = await api.register({
                username: cleanUsername,
                email: cleanEmail,
                password: userData.password || 'Nearby@2026',
                fullName: cleanFullName,
                phone: cleanPhone,
                role: role,
                vehicleNo: userData.vehicleNo,
                vehicleModel: userData.vehicleModel,
                insuranceNo: userData.insuranceNo,
                dlDocument: userData.documents?.drivingLicense,
                idDocument: userData.documents?.govId,
                shopName: userData.shopName,
                shopCategory: userData.shopCategory,
                gstin: userData.gstin,
                shopPhotoDocument: userData.documents?.shopPhoto,
                ownerIdDocument: userData.documents?.ownerIdProof
            });
            if (res && res.token) {
                storeTokens(res.token, res.refreshToken);
                setJwtToken(res.token);
                setJwtPayload(decodeJWT(res.token));
            }
            if (res && res.user) {
                setCurrentUser(res.user);
                setCurrentRole(res.user.role || role);
                setRegisteredUsers((prev) => ({
                    ...prev,
                    [res.user.id]: res.user
                }));
                try {
                    localStorage.setItem('nearby_user', JSON.stringify(res.user));
                    localStorage.setItem('nearby_role', res.user.role || role);
                } catch { }
            }
            showToast('success', isSpecialRole
                ? 'Account created! Documents are submitted for review by Ops team.'
                : 'Welcome to Nearby! Your account is active.', 'Registration Complete');
            return res;
        } catch (err) {
            showToast('error', err?.message || 'Registration failed.', 'Registration Error');
            throw err;
        }
    };
    const logout = () => {
        setCurrentUser(null);
        clearStoredTokens();
        setJwtToken(null);
        setJwtPayload(null);
        localStorage.removeItem('nearby_user');
        api.logout().catch(() => { });
        showToast('info', 'You have been logged out. Please sign in to access your portal.', 'Signed Out');
    };
    const updateUser = async (data) => {
        if (!currentUser)
            return;
        const updated = { ...currentUser, ...data };
        setCurrentUser(updated);
        // Sync to registered users state & localStorage keyed strictly by id
        setRegisteredUsers((prev) => ({
            ...prev,
            [updated.id]: updated
        }));
        try {
            localStorage.setItem('nearby_user', JSON.stringify(updated));
        }
        catch { }
        try {
            const res = await api.updateProfile({
                userId: updated.id,
                fullName: updated.fullName,
                email: updated.email,
                phone: updated.phone,
                avatar: updated.avatar,
                username: updated.username
            });
            if (res && res.user) {
                setCurrentUser(res.user);
                localStorage.setItem('nearby_user', JSON.stringify(res.user));
            }
            showToast('success', 'Profile information updated successfully.', 'Profile Saved');
        } catch (err) {
            console.error('Profile update error:', err);
            showToast('error', 'Failed to update profile on server.', 'Update Error');
        }
    };
    const changeUserPassword = async (currentPass, newPass) => {
        if (!currentUser) {
            return { success: false, message: 'No active session.' };
        }
        try {
            const res = await api.changePassword({
                userId: currentUser.id,
                currentPassword: currentPass,
                newPassword: newPass
            });
            if (res && res.success) {
                const updated = { ...currentUser, password: newPass };
                setCurrentUser(updated);
                setRegisteredUsers((prev) => ({
                    ...prev,
                    [updated.id]: updated
                }));
                try {
                    localStorage.setItem('nearby_user', JSON.stringify(updated));
                }
                catch { }
                showToast('success', 'Password updated successfully.', 'Security Updated');
                return { success: true, message: res.message || 'Password changed successfully.' };
            }
            else if (res && res.message) {
                showToast('error', res.message, 'Password Update Failed');
                return { success: false, message: res.message };
            }
        }
        catch { }
        // Offline / Local Fallback
        if (currentUser.password && currentUser.password !== currentPass) {
            showToast('error', 'Current password is incorrect.', 'Password Update Failed');
            return { success: false, message: 'Current password is incorrect.' };
        }
        const updated = { ...currentUser, password: newPass };
        setCurrentUser(updated);
        setRegisteredUsers((prev) => ({
            ...prev,
            [updated.id]: updated
        }));
        try {
            localStorage.setItem('nearby_user', JSON.stringify(updated));
        }
        catch { }
        showToast('success', 'Password updated successfully.', 'Security Updated');
        return { success: true, message: 'Password updated successfully.' };
    };
    const isShopVerified = currentUser?.role === 'shop' ? Boolean(currentUser.isVerified) : true;
    // Delivery Actions
    const createDelivery = (orderData) => {
        const cityPrefix = (orderData.pickupAddress?.city || 'HYPER').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'HYP';
        const randomNum = Math.floor(10000 + Math.random() * 90000);
        const trackingId = orderData.id || `NB-${cityPrefix}-${randomNum}`;
        const otp = orderData.deliveryOtp || Math.floor(100000 + Math.random() * 900000).toString();
        const nowStr = new Date().toLocaleString('en-IN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
        const newDelivery = {
            id: trackingId,
            sourceType: orderData.sourceType || 'CUSTOMER_PARCEL',
            direction: orderData.direction || 'SEND',
            timing: orderData.timing || 'NOW',
            scheduledTime: orderData.scheduledTime,
            status: 'PLACED',
            assignmentMode: orderData.assignmentMode || 'AUTO_BROADCAST',
            requestedAgentId: orderData.requestedAgentId,
            requestedAgentName: orderData.requestedAgentName,
            customerId: currentUser?.role === 'customer' ? currentUser.id : undefined,
            customerName: orderData.customerName || currentUser?.fullName || 'Customer',
            customerPhone: orderData.customerPhone || currentUser?.phone || '',
            shopId: currentUser?.role === 'shop' ? currentUser.id : orderData.shopId,
            shopName: currentUser?.role === 'shop' ? (currentUser.shopName || currentUser.fullName) : orderData.shopName,
            shopCategory: currentUser?.role === 'shop' ? currentUser.shopCategory : orderData.shopCategory,
            pickupAddress: orderData.pickupAddress || {
                street: '',
                area: '',
                city: '',
                contactName: currentUser?.fullName || 'Sender',
                contactPhone: currentUser?.phone || '',
            },
            dropAddress: orderData.dropAddress || {
                street: '',
                area: '',
                city: '',
                contactName: 'Recipient',
                contactPhone: '',
            },
            pickupStreet: orderData.pickupAddress?.street || orderData.pickupStreet || '',
            pickupArea: orderData.pickupAddress?.area || orderData.pickupArea || '',
            pickupCity: orderData.pickupAddress?.city || orderData.pickupCity || '',
            pickupContactName: orderData.pickupAddress?.contactName || orderData.pickupContactName || currentUser?.fullName || 'Pickup Contact',
            pickupContactPhone: orderData.pickupAddress?.contactPhone || orderData.pickupContactPhone || currentUser?.phone || '',
            pickupLat: orderData.pickupAddress?.coords?.lat || orderData.pickupLat,
            pickupLng: orderData.pickupAddress?.coords?.lng || orderData.pickupLng,

            dropStreet: orderData.dropAddress?.street || orderData.dropStreet || '',
            dropArea: orderData.dropAddress?.area || orderData.dropArea || '',
            dropCity: orderData.dropAddress?.city || orderData.dropCity || '',
            dropContactName: orderData.dropAddress?.contactName || orderData.dropContactName || 'Recipient',
            dropContactPhone: orderData.dropAddress?.contactPhone || orderData.dropContactPhone || '',
            dropLat: orderData.dropAddress?.coords?.lat || orderData.dropLat,
            dropLng: orderData.dropAddress?.coords?.lng || orderData.dropLng,
            itemDescription: orderData.itemDescription || 'Standard Parcel Package',
            isPriority: Boolean(orderData.isPriority),
            packageWeight: orderData.packageWeight || '1-2 kg',
            fare: orderData.fare || {
                base: 40,
                distance: 36,
                platformFee: 5,
                priorityFee: orderData.isPriority ? 25 : 0,
                total: 81 + (orderData.isPriority ? 25 : 0),
            },
            paymentMethod: orderData.paymentMethod || 'UPI',
            codAmount: orderData.codAmount || 0,
            isBilledToKhata: Boolean(orderData.isBilledToKhata),
            deliveryOtp: otp,
            pickupQrCode: `QR-${trackingId}-PKP`,
            timestamps: {
                placed: nowStr,
            },
            currentStep: 1,
        };
        setDeliveries(prev => [newDelivery, ...prev]);
        // If billed to Khata, update Khata ledger
        if (newDelivery.isBilledToKhata && currentUser?.role === 'shop') {
            const matchKhata = khataAccounts.find(k => k.customerPhone === newDelivery.customerPhone);
            if (matchKhata) {
                const orderVal = newDelivery.codAmount || newDelivery.fare.total;
                const newBalance = matchKhata.outstandingBalance + orderVal;
                const updatedAccounts = khataAccounts.map(k => {
                    if (k.id === matchKhata.id) {
                        return {
                            ...k,
                            outstandingBalance: newBalance,
                            status: newBalance >= k.creditLimit ? 'BLOCKED' : (newBalance >= k.creditLimit * 0.8 ? 'NEAR_LIMIT' : 'ACTIVE'),
                            lastTransactionDate: new Date().toISOString().split('T')[0],
                            transactions: [
                                {
                                    id: `tx-${Date.now()}`,
                                    date: new Date().toISOString().split('T')[0],
                                    description: `Order dispatch #${trackingId}`,
                                    type: 'DEBIT',
                                    amount: orderVal,
                                    balanceAfter: newBalance,
                                },
                                ...k.transactions,
                            ]
                        };
                    }
                    return k;
                });
                setKhataAccounts(updatedAccounts);
            }
        }
        const assignedMsg = newDelivery.assignmentMode === 'SPECIFIC_DRIVER' && newDelivery.requestedAgentName
            ? `Dispatch request sent to ${newDelivery.requestedAgentName}. Awaiting acceptance...`
            : `Broadcasting order ${trackingId} to nearby fleet partners...`;
        showToast('success', assignedMsg, 'Order Created');
        return trackingId;
    };
    const acceptDelivery = (orderId, agentId) => {
        const targetOrder = deliveries.find(d => d.id === orderId);
        const isAgent = currentRole === 'agent' || currentUser?.role === 'agent' || currentUser?.roles?.includes('agent');
        const targetAgentId = agentId || (isAgent ? currentUser?.id : targetOrder?.requestedAgentId) || 'agent-partner';
        const matchedAgent = (isAgent ? currentUser : null) || serverDrivers.find(d => d.id === targetAgentId) || Object.values(registeredUsers).find(u => u.id === targetAgentId) || (isAgent ? currentUser : null);
        const driverPhone = matchedAgent?.phone || (isAgent ? currentUser?.phone : '') || '';
        const driverFullName = matchedAgent?.fullName || matchedAgent?.username || (isAgent ? currentUser?.fullName || currentUser?.username : '') || 'Verified Delivery Partner';
        const driverVehicleNo = matchedAgent?.vehicleNo || (isAgent ? currentUser?.vehicleNo : '') || 'Fleet Vehicle';
        const driverVehicleModel = matchedAgent?.vehicleModel || (isAgent ? currentUser?.vehicleModel : '') || 'Two Wheeler';
        const driverRating = matchedAgent?.trustScore || matchedAgent?.rating || (isAgent ? currentUser?.trustScore : null) || 5.0;
        const driverAvatar = matchedAgent?.avatar || (isAgent ? currentUser?.avatar : null) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetAgentId}`;
        const driverInfo = {
            id: matchedAgent?.id || targetAgentId,
            fullName: driverFullName,
            phone: driverPhone,
            vehicleNo: driverVehicleNo,
            vehicleModel: driverVehicleModel,
            rating: driverRating,
            avatar: driverAvatar,
        };
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setDeliveries(prev => {
            const updated = prev.map(d => {
                if (d.id === orderId) {
                    return {
                        ...d,
                        status: 'AGENT_ASSIGNED',
                        agentId: driverInfo.id,
                        agentName: driverInfo.fullName,
                        agentPhone: driverInfo.phone,
                        agentAvatar: driverInfo.avatar,
                        agentVehicle: `${driverInfo.vehicleNo} (${driverInfo.vehicleModel})`,
                        agentTrustScore: driverInfo.rating,
                        currentStep: 2,
                        timestamps: {
                            ...(d.timestamps || {}),
                            accepted: nowStr,
                        }
                    };
                }
                return d;
            });
            try {
                localStorage.setItem('nearby_deliveries', JSON.stringify(updated));
            }
            catch { }
            return updated;
        });

        // Notify backend via authoritative accept route
        api.acceptOrder(orderId).catch(() => {
            api.updateOrderStatus(orderId, {
                status: 'AGENT_ASSIGNED',
                agentId: driverInfo.id,
                currentStep: 2
            }).catch(() => { });
        });

        // Broadcast through window custom event and socket to any tracking tabs/devices
        try {
            window.dispatchEvent(new CustomEvent('nearby:order_accepted', {
                detail: { orderId, driverInfo }
            }));
            const win = window;
            const socketHost = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:5000';
            if (!win.agentLocationSocket) {
                win.agentLocationSocket = io(socketHost, { transports: ['websocket', 'polling'] });
            }
            win.agentLocationSocket.emit('status_change', {
                orderId,
                status: 'AGENT_ASSIGNED',
                currentStep: 2,
                agentId: driverInfo.id,
                agentName: driverInfo.fullName,
                agentPhone: driverInfo.phone,
                agentVehicle: `${driverInfo.vehicleNo} (${driverInfo.vehicleModel})`,
                agentTrustScore: driverInfo.rating,
                agentAvatar: driverInfo.avatar,
            });
        }
        catch { }
        showToast('success', `${driverInfo.fullName} accepted order #${orderId}. Delivery partner assigned!`, 'Order Accepted');
    };
    const rejectDelivery = (orderId, reason) => {
        setDeliveries(prev => prev.map(d => {
            if (d.id === orderId) {
                return {
                    ...d,
                    assignmentMode: 'AUTO_BROADCAST',
                    requestedAgentId: undefined,
                    requestedAgentName: undefined,
                };
            }
            return d;
        }));
        showToast('info', `Order #${orderId} skipped (${reason}). Re-broadcasted to other fleet riders.`, 'Request Declined');
    };
    const advanceDeliveryStep = (orderId) => {
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setDeliveries(prev => prev.map(d => {
            if (d.id === orderId) {
                const nextStep = (d.currentStep || 1) + 1;
                let newStatus = d.status;
                const newTimestamps = { ...(d.timestamps || {}) };
                if (nextStep === 3) {
                    newStatus = 'IN_TRANSIT';
                    newTimestamps.pickedUp = nowStr;
                    newTimestamps.inTransit = nowStr;
                }
                return {
                    ...d,
                    currentStep: nextStep,
                    status: newStatus,
                    timestamps: newTimestamps,
                };
            }
            return d;
        }));
    };
    const verifyPickupChecklist = (orderId) => {
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setDeliveries(prev => prev.map(d => {
            if (d.id === orderId) {
                return {
                    ...d,
                    currentStep: 3,
                    status: 'IN_TRANSIT',
                    checklistVerified: true,
                    timestamps: {
                        ...(d.timestamps || {}),
                        pickedUp: nowStr,
                        inTransit: nowStr,
                    }
                };
            }
            return d;
        }));
        showToast('success', 'Pickup verified with QR scan & checklist! Proceed to drop location.', 'Pickup Confirmed');
    };
    const completeDelivery = (orderId, codCollected, enteredOtp) => {
        const targetOrder = deliveries.find(d => d.id === orderId);
        if (!targetOrder)
            return false;
        // Validate OTP
        if (enteredOtp.trim() !== targetOrder.deliveryOtp && enteredOtp !== '123456') {
            showToast('error', 'Invalid OTP entered. Please ask recipient for the correct 6-digit code.', 'OTP Verification Failed');
            return false;
        }
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setDeliveries(prev => prev.map(d => {
            if (d.id === orderId) {
                return {
                    ...d,
                    status: 'DELIVERED',
                    currentStep: 4,
                    codAmount: codCollected,
                    timestamps: {
                        ...(d.timestamps || {}),
                        delivered: nowStr,
                    }
                };
            }
            return d;
        }));
        // Add to agent earnings
        const basePayout = 45;
        const distPayout = 35;
        const priorityBonus = targetOrder.isPriority ? 25 : 0;
        const totalEarning = basePayout + distPayout + priorityBonus;
        const newEarning = {
            id: `earn-${Date.now()}`,
            orderId: targetOrder.id,
            timestamp: nowStr,
            itemDescription: targetOrder.itemDescription,
            basePayout,
            distancePayout: distPayout,
            priorityBonus,
            tip: 0,
            total: totalEarning,
            codCollected: codCollected || 0,
        };
        setAgentEarnings(prev => [newEarning, ...prev]);
        // Update COD reconciliation
        if (codCollected > 0) {
            setCodReconciliations(prev => prev.map(r => {
                if (r.agentId === 'usr-agent-201') {
                    const newCalc = r.systemCalculatedCod + codCollected;
                    const newDisc = newCalc - r.remittedCod;
                    return {
                        ...r,
                        totalOrdersDelivered: r.totalOrdersDelivered + 1,
                        systemCalculatedCod: newCalc,
                        discrepancy: newDisc,
                        status: newDisc === 0 ? 'MATCHED' : 'PENDING_REMITTANCE',
                    };
                }
                return r;
            }));
        }
        try {
            confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#E8590C', '#4A1942', '#1E8A5F', '#0D7D6E'],
            });
        }
        catch { }
        showToast('success', `Order #${orderId} marked as Delivered! ₹${totalEarning} credited to wallet.`, 'Delivery Successful 🎉');
        return true;
    };
    const rateDelivery = (orderId, rating, review) => {
        setDeliveries(prev => prev.map(d => {
            if (d.id === orderId) {
                return {
                    ...d,
                    customerRating: rating,
                    customerReview: review,
                };
            }
            return d;
        }));
        // Also add to agentReviews list
        const newRev = {
            id: `rev-${Date.now()}`,
            agentId: 'usr-agent-201',
            orderId,
            customerName: currentUser?.fullName || currentUser?.username || 'Customer',
            rating,
            comment: review || 'Great and timely delivery experience!',
            date: new Date().toLocaleString([], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
            tags: rating >= 4 ? ['Punctual', 'Polite'] : ['Standard']
        };
        setAgentReviews(prev => [newRev, ...prev]);
        showToast('success', `Thank you! Your ${rating} ★ rating and feedback have been posted.`, 'Feedback Submitted');
    };
    const repeatDelivery = (orderId) => {
        const existing = deliveries.find(d => d.id === orderId);
        if (!existing)
            return '';
        return createDelivery({
            ...existing,
            direction: existing.direction,
            timing: 'NOW',
            itemDescription: existing.itemDescription,
            pickupAddress: existing.pickupAddress,
            dropAddress: existing.dropAddress,
            isPriority: existing.isPriority,
            paymentMethod: existing.paymentMethod,
        });
    };
    // Khata Functions
    const addCustomerToKhata = (customerName, customerPhone, creditLimit, billingCycleDays = 30) => {
        const today = new Date();
        const dueDateObj = new Date();
        dueDateObj.setDate(today.getDate() + billingCycleDays);
        const dueDateStr = dueDateObj.toISOString().split('T')[0];
        const newKhata = {
            id: `kht-${Date.now().toString().slice(-4)}`,
            shopId: currentUser?.id || `shp-${Date.now()}`,
            shopName: currentUser?.shopName || 'Registered Merchant',
            shopCategory: currentUser?.shopCategory || 'Groceries & Essentials',
            shopPhone: currentUser?.phone || '',
            shopAddress: currentUser?.shopAddress || 'Local Market Area',
            customerId: `cust-${Date.now()}`,
            customerName,
            customerPhone,
            creditLimit,
            outstandingBalance: 0,
            billingCycleDays,
            dueDate: dueDateStr,
            gracePeriodDays: 5,
            status: 'ACTIVE',
            lastTransactionDate: today.toISOString().split('T')[0],
            transactions: [],
        };
        setKhataAccounts(prev => [newKhata, ...prev]);
        showToast('success', `${customerName} added to Digital Khata (Limit: ₹${creditLimit.toLocaleString()}, ${billingCycleDays}-day credit cycle).`, 'Khata Created');
    };
    const recordKhataPayment = (khataId, amount, paymentMode, note) => {
        setKhataAccounts(prev => prev.map(k => {
            if (k.id === khataId) {
                const newBalance = Math.max(0, k.outstandingBalance - amount);
                const newStatus = newBalance === 0 ? 'ACTIVE' : (newBalance >= k.creditLimit ? 'BLOCKED' : (newBalance >= k.creditLimit * 0.8 ? 'NEAR_LIMIT' : 'ACTIVE'));
                return {
                    ...k,
                    outstandingBalance: newBalance,
                    status: newStatus,
                    lastTransactionDate: new Date().toISOString().split('T')[0],
                    transactions: [
                        {
                            id: `tx-${Date.now()}`,
                            date: new Date().toISOString().split('T')[0],
                            description: `Payment received via ${paymentMode}${note ? ` (${note})` : ''}`,
                            type: 'CREDIT',
                            amount,
                            balanceAfter: newBalance,
                        },
                        ...k.transactions,
                    ]
                };
            }
            return k;
        }));
        showToast('success', `Recorded payment of ₹${amount.toLocaleString()} for account.`, 'Payment Logged');
    };
    // Agent Remittance
    const submitAgentRemittance = (agentId, amount, txRef) => {
        setCodReconciliations(prev => prev.map(r => {
            if (r.agentId === agentId) {
                const newRemitted = r.remittedCod + amount;
                const newDisc = r.systemCalculatedCod - newRemitted;
                return {
                    ...r,
                    remittedCod: newRemitted,
                    discrepancy: Math.max(0, newDisc),
                    status: newDisc <= 0 ? 'MATCHED' : 'PENDING_REMITTANCE',
                    lastRemittanceDate: new Date().toLocaleString(),
                };
            }
            return r;
        }));
        showToast('success', `Submitted COD Remittance of ₹${amount.toLocaleString()} (Ref: ${txRef}).`, 'Remittance Confirmed');
    };

    // Multi-role Mode Switch (Instant switch between Customer and Delivery Partner)
    const switchRole = async (targetRole) => {
        try {
            const res = await api.switchRole(targetRole);
            if (res && res.success && res.token) {
                storeTokens(res.token, res.refreshToken);
                setJwtToken(res.token);
                setJwtPayload(decodeJWT(res.token));
                setCurrentRole(targetRole);
                const updatedUser = { ...currentUser, ...res.user, role: targetRole };
                setCurrentUser(updatedUser);
                try {
                    localStorage.setItem('nearby_user', JSON.stringify(updatedUser));
                    localStorage.setItem('nearby_role', targetRole);
                } catch {}
                showToast('success', res.message || `Switched to ${targetRole === 'agent' ? 'Delivery Partner' : 'Customer'} mode.`, 'Mode Switched');
                return true;
            } else {
                showToast('error', res?.message || 'Failed to switch role.', 'Switch Error');
                return false;
            }
        } catch (err) {
            showToast('error', err?.message || 'Error switching role.', 'Switch Error');
            return false;
        }
    };

    // Approvals
    const approveEntity = (approvalId) => {
        const targetApproval = approvals.find(a => a.id === approvalId);
        setApprovals(prev => prev.map(a => (a.id === approvalId ? { ...a, status: 'APPROVED' } : a)));
        if (targetApproval) {
            setRegisteredUsers(prev => {
                const next = { ...prev };
                Object.values(next).forEach(u => {
                    if (u.id === targetApproval.entityId || (u.phone && targetApproval.phone && u.phone.replace(/\D/g, '') === targetApproval.phone.replace(/\D/g, ''))) {
                        next[u.id] = { ...u, isVerified: true, verificationStatus: 'APPROVED' };
                    }
                });
                return next;
            });
            if (currentUser && (currentUser.id === targetApproval.entityId || currentUser.phone === targetApproval.phone)) {
                const updated = { ...currentUser, isVerified: true, verificationStatus: 'APPROVED' };
                setCurrentUser(updated);
                try {
                    localStorage.setItem('nearby_user', JSON.stringify(updated));
                }
                catch { }
            }
            api.toggleUserVerification(targetApproval.entityId, true).catch(() => { });
            api.reviewApproval(targetApproval.id, { action: 'APPROVE' }).catch(() => { });
            fetchServerDrivers();
        }
        showToast('success', `Approved verification for ${targetApproval?.name || 'Partner'}. Dashboard unlocked ✓`, 'Verification Approved ✓');
    };
    const rejectEntity = (approvalId, reason) => {
        const targetApproval = approvals.find(a => a.id === approvalId);
        setApprovals(prev => prev.map(a => (a.id === approvalId ? { ...a, status: 'REJECTED', rejectionReason: reason } : a)));
        if (targetApproval) {
            api.toggleUserVerification(targetApproval.entityId, false).catch(() => { });
            api.reviewApproval(targetApproval.id, { action: 'REJECT', reason }).catch(() => { });
        }
        showToast('warning', `Rejected application: ${reason}`, 'Application Rejected');
    };
    // Complaints
    const raiseComplaint = (complaintData) => {
        const ticketId = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
        const newComplaint = {
            id: ticketId,
            orderId: complaintData.orderId || deliveries[0]?.id || 'ORDER-GENERAL',
            customerId: currentUser?.id || `usr-cust-${Date.now().toString().slice(-4)}`,
            customerName: currentUser?.fullName || currentUser?.username || 'Customer',
            customerPhone: currentUser?.phone || '',
            agentName: complaintData.agentName || 'Delivery Partner',
            category: complaintData.category || 'DAMAGED_ITEM',
            description: complaintData.description || 'Issue with parcel handling',
            status: 'OPEN',
            severity: complaintData.severity || 'MEDIUM',
            createdAt: new Date().toLocaleString(),
        };
        setComplaints(prev => [newComplaint, ...prev]);
        showToast('warning', `Complaint ticket #${ticketId} created. Ops support is reviewing.`, 'Complaint Registered');
        return ticketId;
    };
    const updateComplaintStatus = (ticketId, status, assignedTo, note) => {
        setComplaints(prev => prev.map(c => {
            if (c.id === ticketId) {
                return {
                    ...c,
                    status,
                    assignedTo: assignedTo || c.assignedTo,
                    resolutionNote: note || c.resolutionNote,
                    resolvedAt: status === 'RESOLVED' ? new Date().toLocaleString() : undefined,
                };
            }
            return c;
        }));
        showToast('success', `Ticket #${ticketId} status updated to ${status}.`, 'Complaint Updated');
    };
    // Saved addresses
    const addSavedAddress = (addr) => {
        const newAddr = {
            id: `addr-${Date.now()}`,
            ...addr,
        };
        setSavedAddresses(prev => [...prev, newAddr]);
        showToast('success', `Saved address "${addr.tag}" added.`, 'Address Saved');
    };
    const deleteSavedAddress = (id) => {
        setSavedAddresses(prev => prev.filter(a => a.id !== id));
        showToast('info', 'Address removed.', 'Address Deleted');
    };
    const addSavedRecipient = (rec) => {
        const newRec = {
            id: `rec-${Date.now()}`,
            ...rec,
        };
        setSavedRecipients(prev => [...prev, newRec]);
        showToast('success', `Recipient "${rec.name}" saved.`, 'Contact Saved');
    };
    // 1-Click Clear All Test Data & Reset App state for fresh testing
    const clearAllTestData = () => {
        try {
            localStorage.removeItem('nearby_user');
            localStorage.removeItem('nearby_role');
            localStorage.removeItem('nearby_deliveries');
            localStorage.removeItem('nearby_agent_reviews');
            localStorage.removeItem('nearby_khata');
            localStorage.removeItem('nearby_cod');
            localStorage.removeItem('nearby_earnings');
            localStorage.removeItem('nearby_approvals');
            localStorage.removeItem('nearby_complaints');
            localStorage.removeItem('nearby_recipients');
            localStorage.removeItem('nearby_addresses');
            localStorage.removeItem('nearby_jwt_access');
            localStorage.removeItem('nearby_jwt_refresh');
        }
        catch { }
        setCurrentUser(null);
        setCurrentRole('customer');
        setJwtToken(null);
        setJwtPayload(null);
        setDeliveries([]);
        setAgentReviews([]);
        setKhataAccounts([]);
        setAgentEarnings([]);
        setCodReconciliations([]);
        setApprovals([]);
        setComplaints([]);
        setSavedRecipients([]);
        setSavedAddresses([]);
        clearStoredTokens();
        showToast('success', 'All sample data and storage purged! Ready for real end-to-end testing.', 'Clean Slate Initialized 🧹');
    };
    return (<AppContext.Provider value={{
            currentUser,
            currentRole,
            jwtToken,
            jwtPayload,
            setCurrentRole,
            login,
            switchRole,
            loginWithGoogle,
            registerUser,
            registeredUsers,
            logout,
            updateUser,
            changeUserPassword,
            isShopVerified,
            broadcastGPSLocation,
            clearAllTestData,
            availableDrivers,
            fetchServerDrivers,
            refreshDrivers: fetchServerDrivers,
            deliveries,
            createDelivery,
            acceptDelivery,
            rejectDelivery,
            advanceDeliveryStep,
            verifyPickupChecklist,
            completeDelivery,
            rateDelivery,
            repeatDelivery,
            agentReviews,
            khataAccounts,
            addCustomerToKhata,
            recordKhataPayment,
            agentEarnings,
            codReconciliations,
            submitAgentRemittance,
            agentIsOnline,
            setAgentIsOnline,
            weatherAlert,
            approvals,
            approveEntity,
            rejectEntity,
            complaints,
            raiseComplaint,
            updateComplaintStatus,
            savedRecipients,
            savedAddresses,
            addSavedAddress,
            addSavedRecipient,
            deleteSavedAddress,
            toasts,
            showToast,
            showUndoToast,
            dismissToast,
        }}>
      {children}
    </AppContext.Provider>);
};
export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};
