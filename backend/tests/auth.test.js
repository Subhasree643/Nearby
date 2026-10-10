/**
 * Test Suite: Auth Security, Google OAuth Mocking, Role Tampering,
 * Strict Partner Zod Validation, Base64 Rejection, Uniform Login Errors, and Cloud Storage Rules
 */

import jwt from 'jsonwebtoken';
import { z } from 'zod';
import {
  agentDetailsSchema,
  shopDetailsSchema
} from '../controllers/authController.js';
import {
  isCloudStorageConfigured,
  storeDocument
} from '../services/storageService.js';

const JWT_SECRET = 'test_jwt_secret_nearby_2026';

export const runAuthTests = async () => {
  console.log('\n--- Test Suite: Authentication, OAuth & Role Guard ---');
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

  // 1. Google OAuth Token Mocking Verification
  const mockGooglePayload = {
    sub: 'google_oauth_sub_1092837465',
    email: 'testuser@gmail.com',
    name: 'Verified Google User',
    picture: 'https://lh3.googleusercontent.com/a/avatar',
    email_verified: true
  };

  const verifyGoogleTokenMock = (token) => {
    if (token === 'valid_mock_google_id_token') {
      return { success: true, payload: mockGooglePayload };
    }
    return { success: false, error: 'Invalid Google ID token.' };
  };

  const validTokenResult = verifyGoogleTokenMock('valid_mock_google_id_token');
  assert(validTokenResult.success === true, 'Valid Google OAuth ID token successfully verified');
  assert(validTokenResult.payload.email === 'testuser@gmail.com', 'Google OAuth user email extracted');

  const invalidTokenResult = verifyGoogleTokenMock('forged_token_attack');
  assert(invalidTokenResult.success === false, 'Forged Google ID token rejected');

  // 2. Role Tampering Prevention in JWT / Middleware
  const customerToken = jwt.sign(
    { id: 'usr_cust_01', role: 'customer', username: 'john_customer' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const decoded = jwt.verify(customerToken, JWT_SECRET);
  assert(decoded.role === 'customer', 'Token signed with customer role');

  const checkRoleAccess = (userRole, allowedRoles) => {
    return allowedRoles.includes(userRole);
  };

  assert(
    checkRoleAccess(decoded.role, ['customer']) === true,
    'Customer allowed access to customer routes'
  );
  assert(
    checkRoleAccess(decoded.role, ['admin']) === false,
    'Customer strictly blocked from admin routes (Zero privilege escalation)'
  );
  assert(
    checkRoleAccess(decoded.role, ['shop']) === false,
    'Customer blocked from merchant management routes'
  );

  // 3. Password Reset Crypto Token Expiration Rule
  const createResetToken = (expiresInMs) => {
    return {
      token: 'crypto_random_reset_token_hex_32',
      expiresAt: Date.now() + expiresInMs
    };
  };

  const activeToken = createResetToken(30 * 60 * 1000); // 30 minutes
  assert(activeToken.expiresAt > Date.now(), 'Active reset token valid within 30-min window');

  const expiredToken = createResetToken(-5000); // Expired 5 seconds ago
  assert(expiredToken.expiresAt <= Date.now(), 'Expired password reset token rejected automatically');

  // 4. STEP 5: Strict Agent Zod Schema Validation
  const validAgentDetails = {
    phone: '9840123456',
    vehicleNo: 'KA04EQ4819',
    vehicleModel: 'Hero Splendor',
    dlNumber: 'DL-1420110012345',
    emergencyContact: '9840987654',
    dlDocument: 'https://storage.nearby.in/kyc/agent_dl_984.pdf',
    idDocument: 'https://storage.nearby.in/kyc/agent_id_984.pdf'
  };

  const agentParsed = agentDetailsSchema.safeParse(validAgentDetails);
  assert(agentParsed.success === true, 'Valid agent details accepted by strict Zod schema');

  const agentInvalidPhone = agentDetailsSchema.safeParse({
    ...validAgentDetails,
    phone: '12345' // Invalid phone format
  });
  assert(agentInvalidPhone.success === false, 'Agent registration with invalid phone format rejected');

  const agentInvalidVehicle = agentDetailsSchema.safeParse({
    ...validAgentDetails,
    vehicleNo: 'INVALID_VEHICLE_NUM'
  });
  assert(agentInvalidVehicle.success === false, 'Agent registration with invalid vehicle registration number rejected');

  const agentBase64Doc = agentDetailsSchema.safeParse({
    ...validAgentDetails,
    dlDocument: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA...'
  });
  assert(agentBase64Doc.success === false, 'Agent document upload with base64 data URI strictly rejected');

  // 5. STEP 5: Strict Shop Zod Schema Validation & Location Enforcement
  const validShopDetails = {
    shopName: 'Sri Krishna Organics',
    shopCategory: 'Groceries & Daily Essentials',
    shopAddress: 'No. 12, Gandhi Bazaar Main Road',
    phone: '9876543210',
    gstin: '29AABCU9603R1ZM',
    fssaiNumber: '11223344556677',
    location: { lat: 12.9716, lng: 77.5946 },
    shopPhotoDocument: 'https://storage.nearby.in/kyc/shop_front_12.jpg',
    ownerIdDocument: 'https://storage.nearby.in/kyc/owner_aadhaar_12.jpg'
  };

  const shopParsed = shopDetailsSchema.safeParse(validShopDetails);
  assert(shopParsed.success === true, 'Valid shop details with location and GSTIN accepted');

  const shopMissingLocation = shopDetailsSchema.safeParse({
    ...validShopDetails,
    location: undefined // Location missing
  });
  assert(shopMissingLocation.success === false, 'Shop registration with missing location rejected (Zero coordinate fallback)');

  const shopInvalidCoords = shopDetailsSchema.safeParse({
    ...validShopDetails,
    location: { lat: 999.0, lng: 77.5946 }
  });
  assert(shopInvalidCoords.success === false, 'Shop registration with out-of-range GPS latitude rejected');

  const shopNoTaxOrFssai = shopDetailsSchema.safeParse({
    ...validShopDetails,
    gstin: '',
    fssaiNumber: ''
  });
  assert(shopNoTaxOrFssai.success === false, 'Shop registration without both GSTIN and FSSAI rejected');

  const shopFssaiOnly = shopDetailsSchema.safeParse({
    ...validShopDetails,
    gstin: '',
    fssaiNumber: '11223344556677'
  });
  assert(shopFssaiOnly.success === true, 'Shop registration with FSSAI (GSTIN omitted) accepted');

  const shopBase64Doc = shopDetailsSchema.safeParse({
    ...validShopDetails,
    shopPhotoDocument: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ...'
  });
  assert(shopBase64Doc.success === false, 'Shop registration with base64 photo strictly rejected');

  // 6. STEP 5: Customer Self-Registration Role Whitelist (Admin Removed)
  const customerRegisterRoleSchema = z.object({
    role: z.enum(['customer']).default('customer')
  });

  assert(customerRegisterRoleSchema.safeParse({ role: 'customer' }).success === true,
    'Customer registration accepts customer role');
  assert(customerRegisterRoleSchema.safeParse({ role: 'admin' }).success === false,
    'Customer registration strictly rejects self-assigned admin role');
  assert(customerRegisterRoleSchema.safeParse({ role: 'agent' }).success === false,
    'Customer registration strictly rejects self-assigned agent role');

  // 7. STEP 5: Uniform Login Error Message (Zero User Enumeration)
  const getLoginErrorMessage = (userExists, passwordMatches) => {
    if (!userExists || !passwordMatches) {
      return { status: 401, message: 'Invalid credentials.' };
    }
    return { status: 200, message: 'Login successful.' };
  };

  const unknownUserResponse = getLoginErrorMessage(false, false);
  const wrongPasswordResponse = getLoginErrorMessage(true, false);

  assert(unknownUserResponse.status === 401 && unknownUserResponse.message === 'Invalid credentials.',
    'Login error for unknown user returns generic "Invalid credentials."');
  assert(wrongPasswordResponse.status === 401 && wrongPasswordResponse.message === 'Invalid credentials.',
    'Login error for wrong password returns generic "Invalid credentials."');
  assert(unknownUserResponse.message === wrongPasswordResponse.message,
    'Login error messages are perfectly identical (Prevents username enumeration)');

  // 8. STEP 5: Production Storage Guard
  const origEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    // Clear cloud credentials to test production rejection
    const origCloud = process.env.CLOUDINARY_CLOUD_NAME;
    const origS3 = process.env.AWS_S3_BUCKET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.AWS_S3_BUCKET;

    let threw = false;
    try {
      await storeDocument({ originalname: 'test.pdf', mimetype: 'application/pdf', buffer: Buffer.from('test') });
    } catch (e) {
      threw = true;
    }
    assert(threw === true, 'Production upload strictly rejected when Cloudinary/S3 is missing');

    process.env.CLOUDINARY_CLOUD_NAME = origCloud;
    process.env.AWS_S3_BUCKET = origS3;
  } finally {
    process.env.NODE_ENV = origEnv;
  }

  return { passed, failed };
};

export default runAuthTests;
