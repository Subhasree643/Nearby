import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { translations } from '../i18n/translations';
import { api } from '../services/api';

const LanguageContext = createContext();

// Comprehensive Master UI Phrase Pairs [English, Tamil]
const MANUAL_PHRASES = [
  // Admin & Operations Portal
  ['Operations Control Tower', 'செயல்பாட்டு கட்டுப்பாட்டு கோபுரம்'],
  ['Nearby Platform Admin Portal', 'நியர்பை நிர்வாகி கட்டுப்பாட்டு தளம்'],
  ['Live operational monitoring across active service zones.', 'செயலில் உள்ள சேவை மண்டலங்களில் நேரடி கண்காணிப்பு.'],
  ['Review partner approvals, audit rider COD remittances, and download financial reports.', 'வணிகர் ஒப்புதல்கள், ரைடர் COD கணக்கு தணிக்கை மற்றும் நிதி அறிக்கைகளை பதிவிறக்கவும்.'],
  ['Platform Metrics Period Filter:', 'தள அளவீட்டு கால வடிகட்டி:'],
  ['Platform Metrics Period Filter', 'தள அளவீட்டு கால வடிகட்டி'],
  ['Deliveries Today', 'இன்றைய டெலிவரிகள்'],
  ['Deliveries This Week', 'இந்த வார டெலிவரிகள்'],
  ['Deliveries This Month', 'இந்த மாத டெலிவரிகள்'],
  ['100% System Monitored', '100% கணினி கண்காணிக்கப்பட்டது'],
  ['Platform Gross Revenue', 'தளத்தின் மொத்த வருவாய்'],
  ['Direct Flat Base Rates', 'நேரடி நிலையான கட்டண விகிதங்கள்'],
  ['Active Fleet Online', 'செயலில் உள்ள ரைடர்கள்'],
  ['Real-time GPS Tracking', 'நேரலை ஜிபிஎஸ் கண்காணிப்பு'],
  ['Live GPS Tracking', 'நேரலை ஜிபிஎஸ் கண்காணிப்பு'],
  ['Open Support Tickets', 'திறந்திருக்கும் புகார்கள்'],
  ['Active resolution queue', 'செயலில் உள்ள தீர்வு வரிசை'],
  ['Dispatches & Orders', 'டெலிவரிகள் & ஆர்டர்கள்'],
  ['Registered Platform Users', 'பதிவுசெய்யப்பட்ட பயனர்கள்'],
  ['Platform Dispatches & Financial Ledger', 'தள டெலிவரிகள் & நிதி கணக்கேடு'],
  ['Live audit table with instant search, status filters, and Excel download', 'உடனடி தேடல், வடிகட்டிகள் மற்றும் எக்செல் பதிவிறக்கத்துடன் நேரடி தணிக்கை அட்டவணை'],
  ['Download Excel (.csv)', 'எக்செல் பதிவிறக்கு (.csv)'],
  ['Download Excel', 'எக்செல் பதிவிறக்கு'],
  ['Search by Order ID, area, item, rider...', 'ஆர்டர் எண், பகுதி, பொருள், ரைடர் மூலம் தேடுக...'],
  ['Search by Tracking ID, locality...', 'டிராக்கிங் எண், பகுதி மூலம் தேடுக...'],
  ['Search user by name, email, phone...', 'பெயர், மின்னஞ்சல், எண் மூலம் தேடுக...'],
  ['Search by name, email, phone, role...', 'பெயர், மின்னஞ்சல், எண் மூலம் தேடுக...'],
  ['No deliveries recorded in the platform yet', 'தளத்தில் இதுவரை டெலிவரிகள் எதுவும் பதிவு செய்யப்படவில்லை'],
  ['New customer and merchant delivery orders placed across the system will show up here in real time.', 'புதிய ஆர்டர்கள் பதிவு செய்யப்படும் போது இங்கு உடனடியாகத் தோன்றும்.'],
  ['Platform Users Directory', 'தள பயனர்கள் அடைவு'],
  ['Live accounts registered across Customer, Delivery Agent, and Merchant Shop roles.', 'வாடிக்கையாளர், ரைடர் மற்றும் கடை வணிகர் கணக்குகளின் நேரடி பட்டியல்.'],
  ['KYC Pending', 'KYC நிலுவையில் உள்ளது'],
  ['Manage Users', 'பயனர்கள் மேலாண்மை'],
  ['Manage User Hub', 'பயனர்கள் மேலாண்மை'],
  ['Smart Insights', 'நுண்ணறிவு அறிக்கை'],
  ['KYC Approvals', 'KYC ஒப்புதல்கள்'],
  ['All Dispatches', 'அனைத்து டெலிவரிகள்'],
  ['COD Financials', 'COD நிதி மேலாண்மை'],
  ['Complaints Hub', 'புகார்கள் மையம்'],
  ['Admin Settings', 'நிர்வாக அமைப்புகள்'],
  ['Customer Portal', 'வாடிக்கையாளர் தளம்'],
  ['Delivery Fleet', 'டெலிவரி ரைடர்கள்'],
  ['Merchant Hub', 'வணிகர் தளம்'],
  ['Ops Control Tower', 'செயல்பாட்டு மையம்'],
  ['Item & Route', 'பொருள் & வழித்தடம்'],
  ['Order ID', 'ஆர்டர் எண்'],
  ['Rider Name', 'ரைடர் பெயர்'],
  ['Payment Method', 'கட்டண முறை'],
  ['Total Fare (INR)', 'மொத்த கட்டணம் (₹)'],
  ['Total Fare', 'மொத்த கட்டணம்'],
  ['Placed Time', 'பதிவான நேரம்'],
  ['Pickup Area', 'பிக்-அப் பகுதி'],
  ['Drop Area', 'டெலிவரி பகுதி'],
  ['Item Description', 'பொருள் விவரம்'],
  ['Assigning...', 'ரைடர் நியமிக்கப்படுகிறது...'],
  ['Unassigned', 'ஒதுக்கப்படவில்லை'],
  ['Delivery Package', 'டெலிவரி பார்சல்'],
  ['Local Hub', 'உள்ளூர் மையம்'],
  ['Customer Locality', 'வாடிக்கையாளர் பகுதி'],
  ['Delivery Requests Management', 'டெலிவரி கோரிக்கைகள் மேலாண்மை'],
  ['Platform Logistics Master Ledger', 'தள சரக்கு போக்குவரத்து கணக்கு'],
  ['Complete filterable view of all customer parcel and merchant dispatches city-wide.', 'நகர அளவிலான அனைத்து பார்சல் மற்றும் கடை டெலிவரிகளின் முழுமையான பட்டியல்.'],
  ['All Roles', 'அனைத்து பாத்திரங்கள்'],
  ['Delivery Agent', 'டெலிவரி ரைடர்'],
  ['Shop Merchant', 'கடை வணிகர்'],
  ['Platform Operations Admin', 'தள செயல்பாட்டு நிர்வாகி'],
  ['Pending Approval', 'ஒப்புதல் நிலுவை'],
  ['Pending Review', 'ஒப்புதல் நிலுவை'],
  ['Approve Partner', 'வணிகரை ஏற்றுக்கொள்'],
  ['Reject Partner', 'நிராகரி'],
  ['View Details', 'விவரங்களை பார்'],
  ['User Details', 'பயனர் விவரங்கள்'],
  ['Full Name & Email', 'முழுப் பெயர் & மின்னஞ்சல்'],
  ['Verification', 'சரிபார்ப்பு'],
  ['Verified Partner', 'சரிபார்க்கப்பட்ட கூட்டாளர்'],

  // Service Zones & Maps
  ['Service Zones', 'சேவை மண்டலங்கள்'],
  ['Service Zone Manager', 'சேவை மண்டல மேலாண்மை'],
  ['Service Zones & Fleet Boundaries', 'சேவை மண்டலங்கள் & எல்லைகள்'],
  ['Zero-hardcoding coverage: deploy, configure rates, and activate delivery corridors in any city.', 'எந்த நகரத்திலும் டெலிவரி மண்டலங்களை எளிதாக அமைத்து கட்டணங்களை நிர்ணயிக்கலாம்.'],
  ['Live Geographic Coverage Map', 'நேரடி சேவை வரைபடம்'],
  ['Real-time hub pins & operational radius circles', 'நேரலை மையங்கள் மற்றும் சேவை சுற்றளவு வட்டங்கள்'],
  ['All Corridors', 'அனைத்து மண்டலங்கள்'],
  ['Tirunelveli Hubs', 'திருநெல்வேலி மையங்கள்'],
  ['Other Active Zones', 'பிற செயலில் உள்ள மண்டலங்கள்'],
  ['Tirunelveli Central Hub', 'திருநெல்வேலி மத்திய மையம்'],
  ['Palayamkottai Delivery Hub', 'பாளையங்கோட்டை டெலிவரி மையம்'],
  ['Add Service Zone', 'புதிய சேவை மண்டலம் சேர்க்க'],
  ['Add New Service Zone', 'புதிய சேவை மண்டலம் சேர்க்க'],
  ['Zone Name', 'மண்டல பெயர்'],
  ['Base Rate', 'அடிப்படை கட்டணம்'],
  ['Base Fare', 'அடிப்படை கட்டணம்'],
  ['Per-Km', 'கி.மீ கட்டணம்'],
  ['Per KM Rate', 'கி.மீ கட்டணம்'],
  ['Active Corridors', 'செயலில் உள்ள மண்டலங்கள்'],
  ['Cities Covered', 'இணைக்கப்பட்ட நகரங்கள்'],
  ['Launch Waitlist', 'காத்திருப்பு பட்டியல்'],
  ['Dynamic Pricing', 'டைனமிக் கட்டணம்'],
  ['Surge Rate', 'கூடுதல் கட்டண விகிதம்'],
  ['Standard Operation', 'வழக்கமான இயக்கம்'],

  // Header, Navigation & Themes
  ['Color Palette & Themes', 'வண்ண தீம்கள்'],
  ['Color Palette', 'வண்ணத் தேர்வு'],
  ['Custom Color Picker', 'விருப்ப நிறத் தேர்வு'],
  ['Any HEX Color', 'எந்த நிற HEX குறியீடும்'],
  ['Curated Themes', 'பிரபலமான தீம்கள்'],
  ['Quick Swatches', 'விரைவு நிறங்கள்'],
  ['Default Cyan', 'இயல்பு நிறம்'],
  ['Toggle Dark / Light Mode', 'இரவு / பகல் பயன்முறை'],
  ['Switch Language / மொழியை மாற்று', 'மொழியை மாற்று'],
  ['Give feedback or review experience', 'கருத்து தெரிவிக்க'],
  ['Feedback', 'கருத்து'],
  ['Home & Dashboard', 'முகப்பு & கட்டுப்பாட்டகம்'],
  ['Local Stores', 'உள்ளூர் கடைகள்'],
  ['Send a Parcel', 'பார்சல் அனுப்புக'],
  ['Multi-Stop Errands', 'பல்நோக்கு பயணங்கள்'],
  ['Order History', 'ஆர்டர் வரலாறு'],
  ['Digital Khata', 'டிஜிட்டல் கணக்கு'],
  ['My Profile', 'எனது சுயவிவரம்'],
  ['Trip Radar', 'பயண ரேடார்'],
  ['Active Delivery', 'செயலில் உள்ள டெலிவரி'],
  ['Batch Route', 'தொகுப்பு வழித்தடம்'],
  ['Preferred Shops', 'விருப்பமான கடைகள்'],
  ['Earnings & COD', 'வருமானம் & ரொக்கம்'],
  ['Rider Profile', 'ரைடர் விவரம்'],
  ['Merchant Home', 'வணிகர் முகப்பு'],
  ['New Dispatch', 'புதிய டெலிவரி'],
  ['Store Analytics', 'கடை பகுப்பாய்வு'],
  ['Shop Settings', 'கடை அமைப்புகள்'],
  ['Control Tower', 'கட்டுப்பாட்டு கோபுரம்'],
  ['Provisional Status:', 'தற்காலிக நிலை:'],
  ['Your shop documents are under review by Nearby Ops. Delivery dispatches are operational.', 'உங்கள் கடை ஆவணங்கள் நிர்வாகியின் பரிசீலனையில் உள்ளன. டெலிவரிகள் செயல்படுகின்றன.'],
  ['Partner Mode', 'ரைடர் முறை'],
  ['Customer Mode', 'வாடிக்கையாளர் முறை'],

  // Customer Experience
  ['Lightning-Fast Hyperlocal Deliveries', 'மின்னல் வேக உள்ளூர் டெலிவரி'],
  ['Everything from medicines to hot meals delivered right to your doorstep within your neighborhood.', 'மருந்துகள், உணவுகள் அனைத்தும் 20 நிமிடங்களில் உங்கள் இல்லம் தேடி வரும்.'],
  ['Explore Neighborhood Shops', 'உள்ளூர் கடைகளை ஆராய்க'],
  ['Saved Addresses', 'சேமிக்கப்பட்ட முகவரிகள்'],
  ['Add New Address', 'புதிய முகவரி சேர்க்க'],
  ['Your Basket', 'உங்கள் கூடை'],
  ['Proceed to Checkout', 'செக் அவுட் செய்க'],
  ['Cash on Delivery', 'ரொக்கக் கட்டணம் (COD)'],
  ['Online Payment', 'ஆன்லைன் கட்டணம்'],
  ['Pay & Place Order', 'கட்டணம் செலுத்தி ஆர்டர் செய்'],
  ['Track Order', 'ஆர்டரை கண்காணிக்க'],
  ['Cancel Order', 'ஆர்டரை ரத்து செய்'],
  ['Share Live Tracking', 'நேரலை லிங்க் பகிர்க'],
  ['Pure Veg', 'சைவம் மட்டும்'],
  ['In Stock', 'இருப்பில் உள்ளது'],
  ['Sold Out', 'விற்றுத் தீர்ந்தது'],

  // Rider Experience
  ['Rider Command Center', 'ரைடர் கட்டளை மையம்'],
  ['Duty Status', 'பணி நிலை'],
  ['Go Online for Orders', 'ஆர்டர்களுக்கு ஆன்லைன் செல்லவும்'],
  ['Go Offline', 'ஆஃப்லைன் செல்லவும்'],
  ['COD Cash-in-Hand Balance', 'கையிருப்பு ரொக்கம்'],
  ['Cash Limit', 'ரொக்க வரம்பு'],
  ['Remaining Cash Allowed', 'மீதமுள்ள ரொக்க வரம்பு'],
  ['Remit Cash via UPI', 'UPI மூலம் ரொக்கம் செலுத்துக'],
  ['Accept Delivery', 'டெலிவரியை ஏற்றுக்கொள்'],
  ['Pickup ETA', 'பிக்-அப் நேரம்'],
  ['Estimated Payout', 'மதிப்பிடப்பட்ட வருமானம்'],
  ['Today\'s Earnings', 'இன்றைய வருமானம்'],

  // Shop Owner Experience
  ['Merchant Control Room', 'வணிகர் கட்டுப்பாட்டு அறை'],
  ['Shop Availability', 'கடை திறப்பு நிலை'],
  ['Open Shop', 'கடையைத் திற'],
  ['Close Shop', 'கடையை மூடு'],
  ['Incoming Delivery Requests', 'புதிய டெலிவரி கோரிக்கைகள்'],
  ['Average Kitchen/Prep Time', 'சராசரி தயாரிப்பு நேரம்'],
  ['Catalog & Inventory Management', 'பொருட்கள் பட்டியல் மேலாண்மை'],
  ['Add New Product', 'புதிய பொருள் சேர்க்க'],
  ['Product Name', 'பொருள் பெயர்'],

  // Order Statuses
  ['In Transit', 'வழியில் உள்ளது'],
  ['IN_TRANSIT', 'வழியில் உள்ளது'],
  ['Accepted', 'ஏற்கப்பட்டது'],
  ['ACCEPTED', 'ஏற்கப்பட்டது'],
  ['Picked Up', 'எடுக்கப்பட்டது'],
  ['PICKED_UP', 'எடுக்கப்பட்டது'],
  ['Delivered', 'டெலிவரி முடிந்தது'],
  ['DELIVERED', 'டெலிவரி முடிந்தது'],
  ['Placed', 'பதிவு செய்யப்பட்டது'],
  ['PLACED', 'பதிவு செய்யப்பட்டது'],
  ['Pending', 'நிலுவையில் உள்ளது'],
  ['PENDING', 'நிலுவையில் உள்ளது'],
  ['Cancelled', 'ரத்து செய்யப்பட்டது'],
  ['CANCELLED', 'ரத்து செய்யப்பட்டது'],
  ['Searching', 'தேடப்படுகிறது'],
  ['SEARCHING', 'தேடப்படுகிறது'],
  ['Approved', 'ஒப்புதல் அளிக்கப்பட்டது'],
  ['APPROVED', 'ஒப்புதல் அளிக்கப்பட்டது'],
  ['Rejected', 'நிராகரிக்கப்பட்டது'],
  ['REJECTED', 'நிராகரிக்கப்பட்டது']
];

// Standalone Words [English, Tamil]
const WORD_DICTIONARY = [
  ['Dashboard', 'கட்டுப்பாட்டகம்'],
  ['Orders', 'ஆர்டர்கள்'],
  ['Order', 'ஆர்டர்'],
  ['Users', 'பயனர்கள்'],
  ['User', 'பயனர்'],
  ['Deliveries', 'டெலிவரிகள்'],
  ['Delivery', 'டெலிவரி'],
  ['Dispatches', 'டெலிவரிகள்'],
  ['Dispatch', 'டெலிவரி'],
  ['Riders', 'ரைடர்கள்'],
  ['Rider', 'ரைடர்'],
  ['Agents', 'ரைடர்கள்'],
  ['Agent', 'ரைடர்'],
  ['Drivers', 'ரைடர்கள்'],
  ['Driver', 'ரைடர்'],
  ['Merchants', 'வணிகர்கள்'],
  ['Merchant', 'வணிகர்'],
  ['Shops', 'கடைகள்'],
  ['Shop', 'கடை'],
  ['Customers', 'வாடிக்கையாளர்கள்'],
  ['Customer', 'வாடிக்கையாளர்'],
  ['Admin', 'நிர்வாகி'],
  ['Profile', 'சுயவிவரம்'],
  ['Settings', 'அமைப்புகள்'],
  ['Insights', 'அறிக்கைகள்'],
  ['Approvals', 'ஒப்புதல்கள்'],
  ['Approval', 'ஒப்புதல்'],
  ['Financials', 'நிதி மேலாண்மை'],
  ['Complaints', 'புகார்கள்'],
  ['Complaint', 'புகார்'],
  ['Tickets', 'புகார்கள்'],
  ['Ticket', 'புகார்'],
  ['Status', 'நிலை'],
  ['Payment', 'கட்டணம்'],
  ['Fare', 'கட்டணம்'],
  ['Fares', 'கட்டணங்கள்'],
  ['Revenue', 'வருவாய்'],
  ['Gross', 'மொத்த'],
  ['Earnings', 'வருமானம்'],
  ['Balance', 'இருப்பு'],
  ['Remittance', 'பணம் செலுத்துதல்'],
  ['Remit', 'செலுத்து'],
  ['COD', 'COD (ரொக்கம்)'],
  ['Online', 'ஆன்லைன்'],
  ['Offline', 'ஆஃப்லைன்'],
  ['Active', 'செயலில் உள்ளது'],
  ['Inactive', 'செயலற்றது'],
  ['Verified', 'சரிபார்க்கப்பட்டது'],
  ['Pending', 'நிலுவையில் உள்ளது'],
  ['Accepted', 'ஏற்கப்பட்டது'],
  ['Picked Up', 'எடுக்கப்பட்டது'],
  ['Delivered', 'டெலிவரி முடிந்தது'],
  ['Cancelled', 'ரத்து செய்யப்பட்டது'],
  ['Searching', 'தேடப்படுகிறது'],
  ['Placed', 'பதிவு செய்யப்பட்டது'],
  ['Approved', 'ஒப்புதல் அளிக்கப்பட்டது'],
  ['Rejected', 'நிராகரிக்கப்பட்டது'],
  ['Deactivated', 'செயலிழக்கப்பட்டது'],
  ['Actions', 'செயல்கள்'],
  ['Action', 'செயல்'],
  ['Details', 'விவரங்கள்'],
  ['Detail', 'விவரம்'],
  ['Phone', 'தொலைபேசி'],
  ['Email', 'மின்னஞ்சல்'],
  ['Role', 'பாத்திரம்'],
  ['Roles', 'பாத்திரங்கள்'],
  ['Joined', 'இணைந்த தேதி'],
  ['Date', 'தேதி'],
  ['Time', 'நேரம்'],
  ['Today', 'இன்று'],
  ['Yesterday', 'நேற்று'],
  ['Week', 'வாரம்'],
  ['Month', 'மாதம்'],
  ['Year', 'ஆண்டு'],
  ['Search', 'தேடுக'],
  ['Filter', 'வடிகட்டு'],
  ['Save', 'சேமி'],
  ['Cancel', 'ரத்து செய்'],
  ['Confirm', 'உறுதி செய்'],
  ['Close', 'மூடு'],
  ['Back', 'பின்செல்'],
  ['Next', 'அடுத்து'],
  ['Apply', 'பயன்படுத்து'],
  ['Edit', 'திருத்து'],
  ['Delete', 'நீக்கு'],
  ['Remove', 'நீக்கு'],
  ['View', 'பார்'],
  ['Download', 'பதிவிறக்கு'],
  ['Upload', 'பதிவேற்று'],
  ['Submit', 'சமர்ப்பி'],
  ['Send', 'அனுப்பு'],
  ['Items', 'பொருட்கள்'],
  ['Item', 'பொருள்'],
  ['Route', 'வழித்தடம்'],
  ['Origin', 'தொடக்க இடம்'],
  ['Destination', 'சேருமிடம்'],
  ['Pickup', 'பிக்-அப்'],
  ['Drop', 'டெலிவரி'],
  ['Address', 'முகவரி'],
  ['Addresses', 'முகவரிகள்'],
  ['Light', 'வெளிச்சம்'],
  ['Dark', 'இருள்'],
  ['Logout', 'வெளியேறு'],
  ['Login', 'உள்நுழை'],
  ['Register', 'பதிவு செய்'],
  ['Help', 'உதவி'],
  ['Support', 'ஆதரவு'],
  ['Tracking', 'கண்காணிப்பு'],
  ['Track', 'கண்காணி'],
  ['Live', 'நேரலை'],
  ['Price', 'விலை'],
  ['Category', 'வகை'],
  ['Feedback', 'கருத்து'],
  ['All', 'அனைத்தும்']
];

// Regex escape helper
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build Master Dictionaries (Bidirectional: EN <-> TA)
const buildMasterDictionaries = () => {
  const enToTaMap = new Map();

  // 1. All translations.js key-values
  if (translations && translations.en && translations.ta) {
    for (const key of Object.keys(translations.en)) {
      const enVal = translations.en[key];
      const taVal = translations.ta[key];
      if (typeof enVal === 'string' && typeof taVal === 'string') {
        const enTrim = enVal.trim();
        const taTrim = taVal.trim();
        if (enTrim.length > 0 && taTrim.length > 0) {
          enToTaMap.set(enTrim, taTrim);
        }
      }
    }
  }

  // 2. All Manual Phrases
  for (const [en, ta] of MANUAL_PHRASES) {
    enToTaMap.set(en, ta);
  }

  // Sort EN -> TA by string length DESCENDING (longest match first)
  const enToTa = Array.from(enToTaMap.entries()).sort((a, b) => b[0].length - a[0].length);

  // Build Reverse TA -> EN sorted by Tamil string length DESCENDING
  const taToEnMap = new Map();
  for (const [en, ta] of enToTa) {
    if (!taToEnMap.has(ta)) {
      taToEnMap.set(ta, en);
    }
  }
  const taToEn = Array.from(taToEnMap.entries()).sort((a, b) => b[0].length - a[0].length);

  return { enToTa, taToEn };
};

const { enToTa: MASTER_EN_TO_TA, taToEn: MASTER_TA_TO_EN } = buildMasterDictionaries();
const SORTED_EN_WORDS = [...WORD_DICTIONARY].sort((a, b) => b[0].length - a[0].length);
const SORTED_TA_WORDS = WORD_DICTIONARY.map(([en, ta]) => [ta, en]).sort((a, b) => b[0].length - a[0].length);

// In-Memory cache for original English text to preserve 100% fidelity
const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();
const originalTitleMap = new WeakMap();

export const TAMIL_PHRASE_DICTIONARY = MASTER_EN_TO_TA;

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('nearby_language') || 'en';
  });

  const observerRef = useRef(null);

  const setLanguage = (newLang) => {
    setLanguageState(newLang);
    localStorage.setItem('nearby_language', newLang);
    api.updateProfile({ preferredLanguage: newLang }).catch(() => {});
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ta' : 'en');
  };

  // Bidirectional Translation Engine
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isTranslating = false;

    // Convert English to Tamil
    const translateToTamil = (text) => {
      if (!text || typeof text !== 'string') return text;
      let res = text;

      // Pass 1: Multi-word phrases (longest first)
      for (let i = 0; i < MASTER_EN_TO_TA.length; i++) {
        const [en, ta] = MASTER_EN_TO_TA[i];
        if (res.includes(en)) {
          res = res.replaceAll(en, ta);
        }
      }

      // Pass 2: Standalone words
      for (let j = 0; j < SORTED_EN_WORDS.length; j++) {
        const [word, taWord] = SORTED_EN_WORDS[j];
        const regex = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi');
        if (regex.test(res)) {
          res = res.replace(regex, taWord);
        }
      }

      return res;
    };

    // Convert Tamil back to English
    const translateToEnglish = (text) => {
      if (!text || typeof text !== 'string') return text;
      let res = text;

      // Pass 1: Multi-word phrases (longest first)
      for (let i = 0; i < MASTER_TA_TO_EN.length; i++) {
        const [ta, en] = MASTER_TA_TO_EN[i];
        if (res.includes(ta)) {
          res = res.replaceAll(ta, en);
        }
      }

      // Pass 2: Standalone words
      for (let j = 0; j < SORTED_TA_WORDS.length; j++) {
        const [taWord, enWord] = SORTED_TA_WORDS[j];
        if (res.includes(taWord)) {
          res = res.replaceAll(taWord, enWord);
        }
      }

      return res;
    };

    const translateNode = (node) => {
      if (!node) return;
      const tagName = node.nodeName;
      if (['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(tagName)) return;
      if (node.nodeType === Node.ELEMENT_NODE && node.hasAttribute('data-no-translate')) return;

      // 1. Input & Textarea Placeholders
      if (node.nodeName === 'INPUT' || node.nodeName === 'TEXTAREA') {
        const placeholder = node.placeholder;
        if (placeholder && placeholder.trim().length > 1) {
          if (language === 'ta') {
            if (!originalPlaceholderMap.has(node)) {
              originalPlaceholderMap.set(node, placeholder);
            }
            const translated = translateToTamil(originalPlaceholderMap.get(node) || placeholder);
            if (node.placeholder !== translated) {
              node.placeholder = translated;
            }
          } else if (language === 'en') {
            let targetEnglish = originalPlaceholderMap.get(node);
            if (!targetEnglish || /[\u0B80-\u0BFF]/.test(node.placeholder)) {
              targetEnglish = translateToEnglish(node.placeholder);
            }
            if (node.placeholder !== targetEnglish) {
              node.placeholder = targetEnglish;
            }
          }
        }
        return;
      }

      // 2. Element Titles and aria-labels
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.title && node.title.trim().length > 1) {
          if (language === 'ta') {
            if (!originalTitleMap.has(node)) {
              originalTitleMap.set(node, node.title);
            }
            const translated = translateToTamil(originalTitleMap.get(node) || node.title);
            if (node.title !== translated) {
              node.title = translated;
            }
          } else if (language === 'en') {
            let targetEnglish = originalTitleMap.get(node);
            if (!targetEnglish || /[\u0B80-\u0BFF]/.test(node.title)) {
              targetEnglish = translateToEnglish(node.title);
            }
            if (node.title !== targetEnglish) {
              node.title = targetEnglish;
            }
          }
        }
      }

      // 3. Text Nodes
      if (node.nodeType === Node.TEXT_NODE) {
        const raw = node.textContent;
        const trimmed = raw?.trim();
        if (!trimmed || trimmed.length < 2) return;

        // Skip pure numbers or dates or symbols like "₹120"
        if (/^[\d\s₹.,:;!@#$%^&*()_+\-=\[\]{}|\\]+$/.test(trimmed)) return;

        if (language === 'ta') {
          if (!originalTextMap.has(node)) {
            originalTextMap.set(node, raw);
          }
          const baseText = originalTextMap.get(node) || raw;
          const updated = translateToTamil(baseText);
          if (node.textContent !== updated) {
            node.textContent = updated;
          }
        } else if (language === 'en') {
          let updated = originalTextMap.get(node);
          // If no cached English original or node still contains Tamil text, reverse-translate it!
          if (!updated || /[\u0B80-\u0BFF]/.test(node.textContent)) {
            updated = translateToEnglish(node.textContent);
          }
          if (updated && node.textContent !== updated) {
            node.textContent = updated;
          }
        }
        return;
      }

      // 4. Recurse Child Nodes
      const children = node.childNodes;
      for (let i = 0; i < children.length; i++) {
        translateNode(children[i]);
      }
    };

    // Run initial DOM pass
    isTranslating = true;
    translateNode(document.body);
    isTranslating = false;

    // Disconnect old observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    // Set up active continuous observer for BOTH Tamil and English modes
    const observer = new MutationObserver((mutations) => {
      if (isTranslating) return;
      isTranslating = true;
      try {
        for (const m of mutations) {
          if (m.type === 'childList') {
            for (let i = 0; i < m.addedNodes.length; i++) {
              translateNode(m.addedNodes[i]);
            }
          } else if (m.type === 'characterData') {
            translateNode(m.target);
          }
        }
      } finally {
        isTranslating = false;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
    observerRef.current = observer;

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [language]);

  const t = (key) => {
    if (!key || typeof key !== 'string') return typeof key === 'number' ? String(key) : '';
    const dict = translations[language] || translations.en;
    if (dict && dict[key]) return dict[key];
    if (translations.en && translations.en[key]) return translations.en[key];

    // Fallback translation if key is an English string
    const keyLower = key.toLowerCase();
    if (language === 'ta') {
      const found = MASTER_EN_TO_TA.find(([en]) => en === key || (typeof en === 'string' && en.toLowerCase() === keyLower));
      if (found) return found[1];

      const wordFound = SORTED_EN_WORDS.find(([w]) => typeof w === 'string' && w.toLowerCase() === keyLower);
      if (wordFound) return wordFound[1];
    } else if (language === 'en') {
      const revFound = MASTER_TA_TO_EN.find(([ta]) => ta === key);
      if (revFound) return revFound[1];
    }

    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
