/**
 * Test Suite: Order Lifecycle State Machine, Canonical Transitions,
 * Role-Based Transition Guards, and Delivery OTP Verification
 */

import {
  STATUS_STEPS,
  canTransitionStatus,
  verifyDeliveryOtp,
  isCancellable,
  validateStatusTransition
} from '../services/orderStateMachine.js';

export const runOrderStateMachineTests = async () => {
  console.log('\n--- Test Suite: Order Lifecycle State Machine & OTP Guard ---');
  let passed = 0;
  let failed = 0;

  const assert = (condition, msg) => {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  };

  // 1. Valid Canonical Sequential Steps
  assert(
    canTransitionStatus('PLACED', 'CONFIRMED') === true,
    'Transition from PLACED -> CONFIRMED allowed'
  );
  assert(
    canTransitionStatus('PLACED', 'AGENT_ASSIGNED') === true,
    'Transition from PLACED -> AGENT_ASSIGNED allowed (Direct courier without merchant)'
  );
  assert(
    canTransitionStatus('CONFIRMED', 'AGENT_ASSIGNED') === true,
    'Transition from CONFIRMED -> AGENT_ASSIGNED allowed'
  );
  assert(
    canTransitionStatus('AGENT_ASSIGNED', 'PICKED_UP') === true,
    'Transition from AGENT_ASSIGNED -> PICKED_UP allowed'
  );
  assert(
    canTransitionStatus('PICKED_UP', 'OUT_FOR_DELIVERY') === true,
    'Transition from PICKED_UP -> OUT_FOR_DELIVERY allowed'
  );
  assert(
    canTransitionStatus('OUT_FOR_DELIVERY', 'DELIVERED') === true,
    'Transition from OUT_FOR_DELIVERY -> DELIVERED allowed'
  );

  // 2. Invalid Out-of-Sequence Jumping
  assert(
    canTransitionStatus('PLACED', 'DELIVERED') === false,
    'Illegal jump from PLACED directly to DELIVERED blocked'
  );
  assert(
    canTransitionStatus('PLACED', 'OUT_FOR_DELIVERY') === false,
    'Illegal jump from PLACED to OUT_FOR_DELIVERY blocked'
  );
  assert(
    canTransitionStatus('DELIVERED', 'PICKED_UP') === false,
    'Terminal DELIVERED state cannot transition back to PICKED_UP'
  );
  assert(
    canTransitionStatus('CANCELLED', 'CONFIRMED') === false,
    'Terminal CANCELLED state cannot transition to CONFIRMED'
  );

  // 3. Mandatory 6-Digit Delivery OTP Verification
  const trueOtp = '849201';
  assert(
    verifyDeliveryOtp(trueOtp, '849201').success === true,
    'Matching 6-digit delivery OTP unlocks successful package handover'
  );
  assert(
    verifyDeliveryOtp(trueOtp, '123456').success === false,
    'Mismatched delivery OTP rejected'
  );
  assert(
    verifyDeliveryOtp(trueOtp, '8492').code === 'OTP_INVALID_FORMAT',
    'Short / malformed delivery OTP rejected'
  );
  assert(
    verifyDeliveryOtp(trueOtp, '').code === 'OTP_INVALID_FORMAT',
    'Empty delivery OTP string rejected'
  );

  // 4. Cancellation Eligibility by State
  assert(isCancellable('PLACED') === true, 'Order in PLACED stage is eligible for cancellation');
  assert(isCancellable('CONFIRMED') === true, 'Order in CONFIRMED stage is eligible for cancellation');
  assert(isCancellable('PICKED_UP') === false, 'Order in PICKED_UP stage cannot be cancelled by customer');
  assert(isCancellable('OUT_FOR_DELIVERY') === false, 'Order in OUT_FOR_DELIVERY stage cannot be cancelled');
  assert(isCancellable('DELIVERED') === false, 'Order in DELIVERED stage cannot be cancelled');

  // 5. Role-Based Status Transition Permissions
  const baseOrder = {
    id: 'ORD-7711',
    customerId: 'cust_alice_1',
    shopId: 'shop_bakery_2',
    agentId: 'agent_bob_3',
    status: 'PLACED',
    deliveryOtp: '741258'
  };

  const customerUser = { id: 'cust_alice_1', role: 'customer' };
  const strangerCustomer = { id: 'cust_eve_99', role: 'customer' };
  const shopMerchant = { id: 'shop_bakery_2', role: 'shop' };
  const strangerMerchant = { id: 'shop_pizza_99', role: 'shop' };
  const assignedAgent = { id: 'agent_bob_3', role: 'agent' };
  const strangerAgent = { id: 'agent_mallory_99', role: 'agent' };
  const adminUser = { id: 'admin_super_0', role: 'admin' };

  // Rule 5.1: CONFIRMED - Only merchant or admin
  const shopConfirm = validateStatusTransition({
    user: shopMerchant,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CONFIRMED'
  });
  assert(shopConfirm.success === true, 'Merchant can confirm order from their shop');

  const adminConfirm = validateStatusTransition({
    user: adminUser,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CONFIRMED'
  });
  assert(adminConfirm.success === true, 'Platform admin can confirm order');

  const customerConfirm = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CONFIRMED'
  });
  assert(customerConfirm.success === false && customerConfirm.status === 403,
    'Customer strictly forbidden from confirming order (403)');

  const agentConfirm = validateStatusTransition({
    user: assignedAgent,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CONFIRMED'
  });
  assert(agentConfirm.success === false && agentConfirm.status === 403,
    'Delivery agent strictly forbidden from confirming order (403)');

  // Rule 5.2: AGENT_ASSIGNED - Only agent or admin
  const agentAssign = validateStatusTransition({
    user: assignedAgent,
    order: { ...baseOrder, status: 'CONFIRMED' },
    requestedStatus: 'AGENT_ASSIGNED'
  });
  assert(agentAssign.success === true, 'Delivery agent can accept order assignment');

  const customerAssign = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'CONFIRMED' },
    requestedStatus: 'AGENT_ASSIGNED'
  });
  assert(customerAssign.success === false && customerAssign.status === 403,
    'Customer forbidden from assigning delivery partner (403)');

  // Rule 5.3: PICKED_UP - Only assigned agent or admin
  const agentPickup = validateStatusTransition({
    user: assignedAgent,
    order: { ...baseOrder, status: 'AGENT_ASSIGNED' },
    requestedStatus: 'PICKED_UP'
  });
  assert(agentPickup.success === true, 'Assigned agent can mark order as PICKED_UP');

  const strangerAgentPickup = validateStatusTransition({
    user: strangerAgent,
    order: { ...baseOrder, status: 'AGENT_ASSIGNED' },
    requestedStatus: 'PICKED_UP'
  });
  assert(strangerAgentPickup.success === false && strangerAgentPickup.status === 403,
    'Unassigned agent blocked from marking order as picked up (403)');

  const customerPickup = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'AGENT_ASSIGNED' },
    requestedStatus: 'PICKED_UP'
  });
  assert(customerPickup.success === false && customerPickup.status === 403,
    'Customer blocked from marking order as picked up (403)');

  // Rule 5.4: OUT_FOR_DELIVERY - Only assigned agent or admin
  const agentOutForDelivery = validateStatusTransition({
    user: assignedAgent,
    order: { ...baseOrder, status: 'PICKED_UP' },
    requestedStatus: 'OUT_FOR_DELIVERY'
  });
  assert(agentOutForDelivery.success === true, 'Assigned agent can mark order OUT_FOR_DELIVERY');

  const customerOutForDelivery = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'PICKED_UP' },
    requestedStatus: 'OUT_FOR_DELIVERY'
  });
  assert(customerOutForDelivery.success === false && customerOutForDelivery.status === 403,
    'Customer blocked from marking order out for delivery (403)');

  // Rule 5.5: DELIVERED - Only assigned agent or admin, with strict OTP guard
  const orderOutForDelivery = { ...baseOrder, status: 'OUT_FOR_DELIVERY', deliveryOtp: '741258' };

  // Customer cannot deliver
  const customerDelivered = validateStatusTransition({
    user: customerUser,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '741258'
  });
  assert(customerDelivered.success === false && customerDelivered.status === 403,
    'Customer forbidden from marking order DELIVERED (403)');

  // Merchant cannot deliver
  const shopDelivered = validateStatusTransition({
    user: shopMerchant,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '741258'
  });
  assert(shopDelivered.success === false && shopDelivered.status === 403,
    'Merchant forbidden from marking order DELIVERED (403)');

  // Unassigned agent cannot deliver
  const strangerAgentDelivered = validateStatusTransition({
    user: strangerAgent,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '741258'
  });
  assert(strangerAgentDelivered.success === false && strangerAgentDelivered.status === 403,
    'Unassigned agent forbidden from completing delivery (403)');

  // Assigned agent with WRONG deliveryOtp strictly FAILS
  const wrongOtpDelivered = validateStatusTransition({
    user: assignedAgent,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '999999' // Wrong OTP
  });
  assert(wrongOtpDelivered.success === false && wrongOtpDelivered.code === 'INVALID_OTP',
    'Transition to DELIVERED strictly fails when submitted with wrong deliveryOtp');

  // Assigned agent with MISSING deliveryOtp strictly FAILS
  const missingOtpDelivered = validateStatusTransition({
    user: assignedAgent,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED'
    // deliveryOtp omitted
  });
  assert(missingOtpDelivered.success === false && missingOtpDelivered.code === 'OTP_REQUIRED',
    'Transition to DELIVERED strictly fails when deliveryOtp is missing');

  // Assigned agent with CORRECT deliveryOtp SUCCEEDS
  const correctOtpDelivered = validateStatusTransition({
    user: assignedAgent,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '741258' // Valid matching OTP
  });
  assert(correctOtpDelivered.success === true,
    'Transition to DELIVERED succeeds when assigned agent supplies matching deliveryOtp');

  // Admin with CORRECT deliveryOtp SUCCEEDS
  const adminDelivered = validateStatusTransition({
    user: adminUser,
    order: orderOutForDelivery,
    requestedStatus: 'DELIVERED',
    deliveryOtp: '741258'
  });
  assert(adminDelivered.success === true,
    'Platform Admin can complete delivery with valid deliveryOtp');

  // Rule 5.6: CANCELLED - Only customer on own order or shop on own order before pickup
  const customerCancelOwn = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CANCELLED'
  });
  assert(customerCancelOwn.success === true, 'Customer allowed to cancel their own order before pickup');

  const customerCancelStranger = validateStatusTransition({
    user: strangerCustomer,
    order: { ...baseOrder, status: 'PLACED' },
    requestedStatus: 'CANCELLED'
  });
  assert(customerCancelStranger.success === false && customerCancelStranger.status === 403,
    'Customer blocked from cancelling another user\'s order (403)');

  const customerCancelAfterPickup = validateStatusTransition({
    user: customerUser,
    order: { ...baseOrder, status: 'PICKED_UP' },
    requestedStatus: 'CANCELLED'
  });
  assert(customerCancelAfterPickup.success === false && customerCancelAfterPickup.code === 'CANNOT_CANCEL',
    'Customer blocked from cancelling order after pickup has occurred (400)');

  const shopCancelOwn = validateStatusTransition({
    user: shopMerchant,
    order: { ...baseOrder, status: 'CONFIRMED' },
    requestedStatus: 'CANCELLED'
  });
  assert(shopCancelOwn.success === true, 'Merchant allowed to cancel order from their own shop before pickup');

  const shopCancelStranger = validateStatusTransition({
    user: strangerMerchant,
    order: { ...baseOrder, status: 'CONFIRMED' },
    requestedStatus: 'CANCELLED'
  });
  assert(shopCancelStranger.success === false && shopCancelStranger.status === 403,
    'Merchant blocked from cancelling order from another merchant\'s shop (403)');

  return { passed, failed };
};

export default runOrderStateMachineTests;
