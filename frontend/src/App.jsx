import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';
import { Sidebar } from './components/common/Sidebar';
import { AppHeader } from './components/common/AppHeader';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { ToastContainer } from './components/common/ToastContainer';
import { AIChatbotDrawer } from './components/chat/AIChatbotDrawer';
import { CustomCursor } from './components/common/CustomCursor';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Landing & Auth Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { GoogleCallbackPage } from './pages/auth/GoogleCallbackPage';
import { CompleteProfilePage } from './pages/auth/CompleteProfilePage';
import { ApprovalPendingScreen } from './components/auth/ApprovalPendingScreen';

// Customer Pages
import { CustomerHome } from './pages/customer/CustomerHome';
import { SendParcelPage } from './pages/customer/SendParcelPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { TrackingPage } from './pages/customer/TrackingPage';
import { OrdersHistoryPage } from './pages/customer/OrdersHistoryPage';
import { MyKhataPage } from './pages/customer/MyKhataPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { ErrandChainPage } from './pages/customer/ErrandChainPage';
import { ShopBrowsePage } from './pages/customer/ShopBrowsePage';
import { PublicTrackingPage } from './pages/customer/PublicTrackingPage';

// Agent Pages
import { AgentDashboard } from './pages/agent/AgentDashboard';
import { ActiveDeliveryPage } from './pages/agent/ActiveDeliveryPage';
import { BatchViewPage } from './pages/agent/BatchViewPage';
import { PreferredShopsPage } from './pages/agent/PreferredShopsPage';
import { EarningsCODPage } from './pages/agent/EarningsCODPage';
import { AgentProfilePage } from './pages/agent/AgentProfilePage';

// Shop Owner Pages
import { ShopDashboard } from './pages/shop/ShopDashboard';
import { CreateRequestPage } from './pages/shop/CreateRequestPage';
import { DigitalKhataPage } from './pages/shop/DigitalKhataPage';
import { ShopAnalyticsPage } from './pages/shop/ShopAnalyticsPage';
import { ShopSettingsPage } from './pages/shop/ShopSettingsPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { ApprovalsPage } from './pages/admin/ApprovalsPage';
import { DeliveryRequestsPage } from './pages/admin/DeliveryRequestsPage';
import { AdminFinancialsPage } from './pages/admin/AdminFinancialsPage';
import { ComplaintsPage } from './pages/admin/ComplaintsPage';
import { SmartInsightsPage } from './pages/admin/SmartInsightsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

import { useApp } from './context/AppContext';

const AppLayout = ({ children }) => {
  const location = useLocation();
  const { currentUser } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isAuthOrLanding = location.pathname === '/' || location.pathname.startsWith('/auth') || location.pathname.startsWith('/track');

  // Gatekeeper: If an agent or shop owner is pending admin approval, intercept and show ApprovalPendingScreen
  const isPartnerRoute = location.pathname.startsWith('/agent') || location.pathname.startsWith('/shop');
  const isPendingApproval = isPartnerRoute && currentUser && (currentUser.role === 'agent' || currentUser.role === 'shop') && (currentUser.verificationStatus === 'PENDING' || !currentUser.isVerified);

  if (isPendingApproval) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
        <CustomCursor />
        <main className="flex-1">
          <ApprovalPendingScreen />
        </main>
        <ToastContainer />
      </div>
    );
  }

  if (isAuthOrLanding) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#12141A] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
        <CustomCursor />
        <main className="flex-1">{children}</main>
        <ToastContainer />
      </div>
    );
  }

  // If user is unauthenticated, redirect them to sign-in page
  if (!currentUser) {
    const targetRole = location.pathname.startsWith('/agent')
      ? 'agent'
      : location.pathname.startsWith('/shop')
      ? 'shop'
      : location.pathname.startsWith('/admin')
      ? 'admin'
      : 'customer';
    return <Navigate to={`/auth/login?role=${targetRole}`} replace />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-[#12141A] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
      <CustomCursor />
      <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <AppHeader />
        <main className="flex-1 pb-20 lg:pb-10">{children}</main>
        <MobileBottomNav />
        <AIChatbotDrawer />
      </div>
      <ToastContainer />
    </div>
  );
};

export const App = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppProvider>
          <NotificationProvider>
            <BrowserRouter>
            <AppLayout>
              <Routes>
                {/* Landing & Public Auth Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/track/:token" element={<PublicTrackingPage />} />
                <Route path="/auth/login" element={<LoginPage />} />
                <Route path="/auth/register" element={<RegisterPage />} />
                <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
                <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
                <Route path="/auth/approval-pending" element={<ApprovalPendingScreen />} />
                <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
                <Route path="/auth/complete-profile" element={<CompleteProfilePage />} />

                {/* Customer Portal */}
                <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']}><CustomerHome /></ProtectedRoute>} />
                <Route path="/customer/shops" element={<ProtectedRoute allowedRoles={['customer']}><ShopBrowsePage /></ProtectedRoute>} />
                <Route path="/customer/send" element={<ProtectedRoute allowedRoles={['customer']}><SendParcelPage /></ProtectedRoute>} />
                <Route path="/customer/errands" element={<ProtectedRoute allowedRoles={['customer']}><ErrandChainPage /></ProtectedRoute>} />
                <Route path="/customer/checkout" element={<ProtectedRoute allowedRoles={['customer']}><CheckoutPage /></ProtectedRoute>} />
                <Route path="/customer/tracking" element={<ProtectedRoute allowedRoles={['customer']}><TrackingPage /></ProtectedRoute>} />
                <Route path="/customer/orders" element={<ProtectedRoute allowedRoles={['customer']}><OrdersHistoryPage /></ProtectedRoute>} />
                <Route path="/customer/khata" element={<ProtectedRoute allowedRoles={['customer']}><MyKhataPage /></ProtectedRoute>} />
                <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['customer']}><CustomerProfilePage /></ProtectedRoute>} />

              {/* Delivery Agent Portal */}
              <Route path="/agent" element={<ProtectedRoute allowedRoles={['agent']}><AgentDashboard /></ProtectedRoute>} />
              <Route path="/agent/active" element={<ProtectedRoute allowedRoles={['agent']}><ActiveDeliveryPage /></ProtectedRoute>} />
              <Route path="/agent/batch" element={<ProtectedRoute allowedRoles={['agent']}><BatchViewPage /></ProtectedRoute>} />
              <Route path="/agent/preferred-shops" element={<ProtectedRoute allowedRoles={['agent']}><PreferredShopsPage /></ProtectedRoute>} />
              <Route path="/agent/earnings" element={<ProtectedRoute allowedRoles={['agent']}><EarningsCODPage /></ProtectedRoute>} />
              <Route path="/agent/profile" element={<ProtectedRoute allowedRoles={['agent']}><AgentProfilePage /></ProtectedRoute>} />

              {/* Shop Owner Portal */}
              <Route path="/shop" element={<ProtectedRoute allowedRoles={['shop']}><ShopDashboard /></ProtectedRoute>} />
              <Route path="/shop/create-request" element={<ProtectedRoute allowedRoles={['shop']}><CreateRequestPage /></ProtectedRoute>} />
              <Route path="/shop/khata" element={<ProtectedRoute allowedRoles={['shop']}><DigitalKhataPage /></ProtectedRoute>} />
              <Route path="/shop/analytics" element={<ProtectedRoute allowedRoles={['shop']}><ShopAnalyticsPage /></ProtectedRoute>} />
              <Route path="/shop/settings" element={<ProtectedRoute allowedRoles={['shop']}><ShopSettingsPage /></ProtectedRoute>} />

              {/* Admin Portal */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
              <Route path="/admin/insights" element={<ProtectedRoute allowedRoles={['admin']}><SmartInsightsPage /></ProtectedRoute>} />
              <Route path="/admin/approvals" element={<ProtectedRoute allowedRoles={['admin']}><ApprovalsPage /></ProtectedRoute>} />
              <Route path="/admin/requests" element={<ProtectedRoute allowedRoles={['admin']}><DeliveryRequestsPage /></ProtectedRoute>} />
              <Route path="/admin/financials" element={<ProtectedRoute allowedRoles={['admin']}><AdminFinancialsPage /></ProtectedRoute>} />
              <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={['admin']}><ComplaintsPage /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettingsPage /></ProtectedRoute>} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </NotificationProvider>
      </AppProvider>
    </LanguageProvider>
  </ThemeProvider>
  );
};

export default App;
