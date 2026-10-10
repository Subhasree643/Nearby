export const roleMiddleware = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. User authentication required.'
      });
    }

    const userRoles = Array.isArray(req.user.roles) && req.user.roles.length > 0
      ? req.user.roles
      : [req.user.role];

    const isAllowed = allowedRoles.length === 0 ||
      allowedRoles.includes(req.user.role) ||
      allowedRoles.some(r => userRoles.includes(r));

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.role}' does not have permission to access this resource.`
      });
    }

    next();
  };
};

export const authorizeRoles = (...roles) => {
  const flatRoles = roles.flat();
  return roleMiddleware(flatRoles);
};


/**
 * Gatekeeper for partner verification (Agents & Shop owners)
 * Blocks operational APIs (accept orders, go online, update location)
 * until verificationStatus === 'APPROVED'.
 */
export const requireApproved = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. Authentication required.'
    });
  }

  // Customers and admins are exempt
  if (req.user.role === 'customer' || req.user.role === 'admin') {
    return next();
  }

  // Agents and Shop owners must have verificationStatus === 'APPROVED'
  if (req.user.verificationStatus !== 'APPROVED') {
    return res.status(403).json({
      success: false,
      code: 'VERIFICATION_REQUIRED',
      verificationStatus: req.user.verificationStatus || 'PENDING_APPROVAL',
      rejectionReason: req.user.rejectionReason || null,
      message:
        req.user.verificationStatus === 'REJECTED'
          ? `Your partner application was rejected: ${req.user.rejectionReason || 'Document verification failed.'}`
          : 'Your account is pending verification by Platform Operations. You cannot perform operational actions until approved.'
    });
  }

  next();
};
