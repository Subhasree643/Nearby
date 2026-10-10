import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    id: { 
      type: String, 
      required: true, 
      unique: true, 
      default: () => `USR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}` 
    },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, trim: true, lowercase: true, index: { unique: true, sparse: true } },
    password: { type: String, select: false }, // Never return password hash by default
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, index: true },
    role: {
      type: String,
      enum: ['customer', 'agent', 'shop', 'admin'],
      default: 'customer',
      index: true
    },
    roles: {
      type: [String],
      default: ['customer']
    },
    agentStatus: {
      type: String,
      enum: ['NOT_APPLIED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'],
      default: 'NOT_APPLIED',
      index: true
    },
    avatar: { type: String },
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PENDING'],
      default: 'PENDING_APPROVAL',
      index: true
    },
    rejectionReason: { type: String },
    trustScore: { type: Number, default: 5.0 },
    rating: { type: Number, default: 5.0 },
    ratingsCount: { type: Number, default: 0 },
    isOnline: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    lastLoginAt: { type: Date },
    googleId: { type: String, index: { sparse: true } },

    // User Customization & Preferences
    preferredTheme: { type: String, default: 'cyan' },
    preferredLanguage: { type: String, enum: ['en', 'ta'], default: 'en' },
    notificationChannelPreference: {
      type: String,
      enum: ['EMAIL', 'WHATSAPP', 'BOTH', 'NONE'],
      default: 'BOTH'
    },
    whatsappNumber: { type: String, trim: true },

    // Web Push Notification Tokens (FCM)
    fcmTokens: [{ type: String }],

    // Email Verification Link Tokens (24h validity)
    emailVerified: { type: Boolean, default: false },
    verificationToken: { type: String, select: false },
    verificationTokenExpires: { type: Date, select: false },

    // Password Reset via Email Link (30m validity, single-use)
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },

    // Refresh Token
    refreshToken: { type: String, select: false },

    // Driver Telemetry / Geolocation
    currentLatitude: { type: Number },
    currentLongitude: { type: Number },
    lastLocationUpdate: { type: Date },
    agentLocation: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: {
        type: [Number] // [lng, lat]
      }
    },

    // Customer Saved Addresses (Home / Work / Other with Map Pin)
    savedAddresses: [
      {
        id: { type: String, default: () => `ADDR-${Date.now().toString(36)}` },
        tag: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
        street: { type: String, required: true },
        area: { type: String },
        city: { type: String },
        landmark: { type: String },
        contactName: { type: String },
        contactPhone: { type: String },
        coords: {
          lat: { type: Number },
          lng: { type: Number }
        },
        isDefault: { type: Boolean, default: false }
      }
    ],

    // Delivery Partner Specific Fields
    vehicleNo: { type: String },
    vehicleModel: { type: String },
    dlNumber: { type: String },
    dlDocument: {
      type: String,
      validate: {
        validator: (v) => !v || !v.startsWith('data:'),
        message: 'dlDocument must be an uploaded URL, not a base64 data URI.'
      }
    },
    idDocument: {
      type: String,
      validate: {
        validator: (v) => !v || !v.startsWith('data:'),
        message: 'idDocument must be an uploaded URL, not a base64 data URI.'
      }
    },
    emergencyContact: { type: String },
    insuranceNo: { type: String },
    completedTrips: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    cashInHand: { type: Number, default: 0 },
    codCashInHand: { type: Number, default: 0 },
    codMaxLimit: { type: Number, default: 10000 },
    currentAssignment: {
      orderId: { type: String },
      offeredAt: { type: Date },
      expiresAt: { type: Date }
    },

    // Merchant / Shop Specific Fields
    shopName: { type: String },
    shopCategory: { type: String, default: 'Grocery' },
    gstin: { type: String },
    fssaiNumber: { type: String },
    shopAddress: { type: String },
    operatingHours: { type: mongoose.Schema.Types.Mixed },
    shopPhotoDocument: {
      type: String,
      validate: {
        validator: (v) => !v || !v.startsWith('data:'),
        message: 'shopPhotoDocument must be an uploaded URL, not a base64 data URI.'
      }
    },
    ownerIdDocument: {
      type: String,
      validate: {
        validator: (v) => !v || !v.startsWith('data:'),
        message: 'ownerIdDocument must be an uploaded URL, not a base64 data URI.'
      }
    },
    upiId: { type: String },
    isOpen: { type: Boolean, default: true },
    minimumOrder: { type: Number, default: 0 },
    prepTimeMins: { type: Number, default: 15 },
    products: [
      {
        id: { type: String, default: () => `PRD-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}` },
        name: { type: String, required: true },
        description: { type: String },
        price: { type: Number, required: true },
        category: { type: String, default: 'General' },
        image: { type: String },
        stock: { type: Number, default: 50 },
        isAvailable: { type: Boolean, default: true }
      }
    ],
    location: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: {
        type: [Number] // [longitude, latitude]
      }
    },
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone' }
  },
  {
    timestamps: true
  }
);

// Geospatial indexes for shop discovery and driver auto-assignment
UserSchema.index({ location: '2dsphere' }, { sparse: true });
UserSchema.index({ agentLocation: '2dsphere' }, { sparse: true });

export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export default User;
