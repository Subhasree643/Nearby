/**
 * Canonical Order Lifecycle State Machine and Authorization Engine
 * Enforces valid status transitions, role-based transition access control,
 * and delivery OTP verification.
 */

export const STATUS_STEPS = {
  PLACED: 1,
  CONFIRMED: 2,
  AGENT_ASSIGNED: 3,
  PICKED_UP: 4,
  OUT_FOR_DELIVERY: 5,
  DELIVERED: 6,
  CANCELLED: 0,
  // Legacy aliases
  SEARCHING: 1,
  ACCEPTED: 3,
  IN_TRANSIT: 5,
  ARRIVED: 5
};

export const ALLOWED_TRANSITIONS = {
  SEARCHING: ['CONFIRMED', 'AGENT_ASSIGNED', 'ACCEPTED', 'CANCELLED'],
  PLACED: ['CONFIRMED', 'AGENT_ASSIGNED', 'ACCEPTED', 'CANCELLED'],
  CONFIRMED: ['AGENT_ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'CANCELLED'],
  AGENT_ASSIGNED: ['PICKED_UP', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  ACCEPTED: ['PICKED_UP', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  PICKED_UP: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: []
};

/**
 * Checks whether the state machine permits transition from currentStatus to targetStatus
 */
export const canTransitionStatus = (currentStatus, targetStatus) => {
  return ALLOWED_TRANSITIONS[currentStatus]?.includes(targetStatus) || false;
};

/**
 * Verifies a 6-digit delivery OTP against expected OTP
 */
export const verifyDeliveryOtp = (expectedOtp, submittedOtp) => {
  if (!submittedOtp || typeof submittedOtp !== 'string' || submittedOtp.trim().length !== 6) {
    return { success: false, code: 'OTP_INVALID_FORMAT', message: 'Delivery OTP must be a 6-digit code.' };
  }
  if (submittedOtp.trim() === expectedOtp?.trim()) {
    return { success: true };
  }
  return { success: false, code: 'INVALID_OTP', message: 'Invalid delivery OTP code. Please ask the recipient for the correct 6-digit PIN.' };
};

/**
 * Checks whether an order is eligible for cancellation based on current state
 */
export const isCancellable = (status) => {
  const cancellableStates = ['PLACED', 'CONFIRMED', 'AGENT_ASSIGNED', 'SEARCHING', 'ACCEPTED'];
  return cancellableStates.includes(status);
};

/**
 * Validates role-based status transition rules, authority, and OTP requirements.
 * Returns { success: true } or { success: false, status: HTTP_CODE, code: ERROR_CODE, message: ERROR_MSG }
 */
export const validateStatusTransition = ({ user, order, requestedStatus, deliveryOtp, reason }) => {
  if (!order) {
    return { success: false, status: 404, code: 'ORDER_NOT_FOUND', message: 'Order not found.' };
  }

  const currentStatus = order.status;
  const userRole = user?.role;
  const userId = user?.id || user?._id;

  const userRoles = Array.isArray(user?.roles) ? user.roles : [userRole].filter(Boolean);
  const isAgent = userRole === 'agent' || userRole === 'admin' || userRoles.includes('agent');
  const isShop = userRole === 'shop' || userRole === 'admin' || userRoles.includes('shop');
  const isCustomer = userRole === 'customer' || userRole === 'admin' || userRoles.includes('customer');

  // Handle Cancellation flow
  if (requestedStatus === 'CANCELLED') {
    if (userRole === 'customer' && order.customerId !== userId) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'You can only cancel your own orders.' };
    }
    if (userRole === 'shop' && order.shopId && order.shopId !== userId) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'You can only cancel orders from your own shop.' };
    }
    if (!isCancellable(currentStatus)) {
      return {
        success: false,
        status: 400,
        code: 'CANNOT_CANCEL',
        message: `Order has already progressed to ${currentStatus} and cannot be cancelled.`
      };
    }
    return { success: true };
  }

  // 1. Validate Canonical Transition Allowed
  if (!canTransitionStatus(currentStatus, requestedStatus)) {
    return {
      success: false,
      status: 400,
      code: 'INVALID_TRANSITION',
      message: `Cannot transition order from status ${currentStatus} to ${requestedStatus}.`
    };
  }

  // 2. Role-based transition authorization
  if (requestedStatus === 'CONFIRMED') {
    if (!isShop) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the merchant or admin can confirm this order.' };
    }
  } else if (requestedStatus === 'AGENT_ASSIGNED') {
    if (!isAgent) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only delivery agents can be assigned to orders.' };
    }
  } else if (requestedStatus === 'PICKED_UP') {
    if (!isAgent) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned agent can mark an order as picked up.' };
    }
    if (order.agentId && order.agentId !== userId && userRole !== 'admin') {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned delivery agent can update this order.' };
    }
  } else if (requestedStatus === 'OUT_FOR_DELIVERY') {
    if (!isAgent) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned agent can mark an order out for delivery.' };
    }
    if (order.agentId && order.agentId !== userId && userRole !== 'admin') {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned delivery agent can update this order.' };
    }
  } else if (requestedStatus === 'DELIVERED') {
    if (!isAgent) {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned agent can complete a delivery.' };
    }
    if (order.agentId && order.agentId !== userId && userRole !== 'admin') {
      return { success: false, status: 403, code: 'FORBIDDEN', message: 'Only the assigned delivery agent can complete this delivery.' };
    }

    // Mandatory OTP Verification
    if (!deliveryOtp || !deliveryOtp.trim()) {
      return {
        success: false,
        status: 400,
        code: 'OTP_REQUIRED',
        message: '6-digit recipient delivery OTP is required to complete delivery.'
      };
    }

    const otpResult = verifyDeliveryOtp(order.deliveryOtp, deliveryOtp);
    if (!otpResult.success) {
      return {
        success: false,
        status: 400,
        code: otpResult.code,
        message: otpResult.message
      };
    }
  }

  return { success: true };
};

export default {
  STATUS_STEPS,
  ALLOWED_TRANSITIONS,
  canTransitionStatus,
  verifyDeliveryOtp,
  isCancellable,
  validateStatusTransition
};
