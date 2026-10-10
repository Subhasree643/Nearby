import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getStoredAccessToken } from '../../utils/jwt';
import { ApprovalPendingScreen } from '../auth/ApprovalPendingScreen';

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { currentUser } = useApp();
  const location = useLocation();
  const token = getStoredAccessToken();

  // If no authenticated user or token exists, redirect to login
  if (!currentUser && !token) {
    const defaultRole = allowedRoles?.[0] || 'customer';
    return <Navigate to={`/auth/login?role=${defaultRole}`} state={{ from: location }} replace />;
  }

  // If currentUser is still loading or partially loaded
  if (!currentUser) {
    return null;
  }

  // Role-based access control
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
    // Redirect to their own role dashboard
    return <Navigate to={`/${currentUser.role}`} replace />;
  }

  // Partner Verification Gatekeeper: Block unapproved partners from operational screens
  const isPartner = currentUser.role === 'agent' || currentUser.role === 'shop';
  const isPending = isPartner && (currentUser.verificationStatus === 'PENDING' || currentUser.isVerified === false);

  if (isPending) {
    return <ApprovalPendingScreen />;
  }

  return children;
};
