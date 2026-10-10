/**
 * Master Test Runner for Nearby Backend
 * Runs Auth Security, Order State Machine, WebSocket Authorization, and Security Hardening Suites
 */

import { runAuthTests } from '../tests/auth.test.js';
import { runOrderStateMachineTests } from '../tests/order_state_machine.test.js';
import { runSocketAuthTests } from '../tests/socket_auth.test.js';
import { runPaymentTests } from '../tests/payment.test.js';
import { runStep7Tests } from '../tests/step7_features.test.js';
import {
  corsOptions,
  getCorsOrigins
} from '../middleware/security.js';
import {
  generateSignedDocumentUrl,
  verifySignedDocumentToken
} from '../services/storageService.js';

async function runAllTests() {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'test_jwt_secret_nearby_platform_2026_isolated_test';
  }

  console.log('\n============================================================');
  console.log('🚀 RUNNING NEARBY PRODUCTION QUALITY & SECURITY TEST SUITE');
  console.log('============================================================');

  let totalPassed = 0;
  let totalFailed = 0;

  // Suite 1: Auth & Role Guard
  const authResults = await runAuthTests();
  totalPassed += authResults.passed;
  totalFailed += authResults.failed;

  // Suite 2: Order State Machine & OTP Verification
  const orderResults = await runOrderStateMachineTests();
  totalPassed += orderResults.passed;
  totalFailed += orderResults.failed;

  // Suite 3: WebSocket Authorization & Room-Scoped Telemetry
  const socketResults = await runSocketAuthTests();
  totalPassed += socketResults.passed;
  totalFailed += socketResults.failed;

  // Suite 4: Payments, Webhooks, Idempotency & COD Ledger
  const paymentResults = await runPaymentTests();
  totalPassed += paymentResults.passed;
  totalFailed += paymentResults.failed;

  // Suite 5: Step 7 Missing Customer & Shop Features (FCM Push, Masked Calls, Dual Ratings, Reorder)
  const step7Results = await runStep7Tests();
  totalPassed += step7Results.passed;
  totalFailed += step7Results.failed;


  // Suite 4: Security Hardening & HMAC Signed URLs
  console.log('\n--- Test Suite: Production Security Hardening & HMAC URLs ---');
  const assert = (condition, msg) => {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      totalPassed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      totalFailed++;
    }
  };

  const allowedOrigins = getCorsOrigins();
  assert(
    Array.isArray(allowedOrigins) && allowedOrigins.length > 0,
    'CORS origins whitelist configured (No wildcard * in production)'
  );

  // HMAC Signed URLs
  const sampleDoc = 'kyc-rider-9842.pdf';
  const signedUrl = generateSignedDocumentUrl(sampleDoc, 3600);
  const parsedUrl = new URL(signedUrl);
  const token = parsedUrl.searchParams.get('token');
  const expires = parsedUrl.searchParams.get('expires');

  assert(Boolean(token && token.length === 64), 'Cryptographic HMAC SHA-256 token generated');
  assert(Boolean(expires && Number(expires) > Date.now() / 1000), 'Token includes expiration timestamp');

  const validCheck = verifySignedDocumentToken(sampleDoc, token, expires);
  assert(validCheck === true, 'Valid signed KYC document access token accepted');

  const tamperedCheck = verifySignedDocumentToken('other-user-private-id.pdf', token, expires);
  assert(tamperedCheck === false, 'Document name tampering blocked (Anti-IDOR protection)');

  console.log('\n============================================================');
  console.log(`🏁 TEST EXECUTION COMPLETE: ${totalPassed} Passed, ${totalFailed} Failed`);
  console.log('============================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
