/**
 * External Multi-Channel Notification Engine for Nearby Hyperlocal Platform
 * Supports:
 * 1. Email Notifications (via Nodemailer with HTML templates in English & Tamil)
 * 2. WhatsApp Notifications (via Meta Cloud API / Twilio in English & Tamil)
 * 3. Channel Preferences (EMAIL, WHATSAPP, BOTH, NONE)
 * 4. Language Localization (en / ta) based on recipient settings
 */

import nodemailer from 'nodemailer';
import { User } from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

// Reusable Nodemailer Transporter
let transporter = null;
if (process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

/**
 * Message Templates in English and Tamil
 */
const NOTIFICATION_TEMPLATES = {
  NEW_DISPATCH_AVAILABLE: {
    en: {
      subject: (o) => `⚡ New Nearby Delivery Request: #${o.id}`,
      emailHeading: 'New Delivery Dispatch Available',
      emailBody: (o) => `A new delivery request #${o.id} is available near your area.<br>
        <strong>Pickup:</strong> ${o.pickupArea || o.pickupStreet || 'Indiranagar'}<br>
        <strong>Drop:</strong> ${o.dropArea || o.dropStreet || 'Koramangala'}<br>
        <strong>Est. Payout:</strong> ₹${o.totalFare || 81}`,
      whatsapp: (o, link) => `⚡ *Nearby Partner Alert*\nNew dispatch request available near you!\nOrder ID: #${o.id}\nPickup: ${o.pickupArea || 'Indiranagar'}\nDrop: ${o.dropArea || 'Koramangala'}\nEst. Fare: ₹${o.totalFare || 81}\nOpen radar to accept: ${link}`,
      actionText: 'View & Accept Dispatch'
    },
    ta: {
      subject: (o) => `⚡ புதிய டெலிவரி கோரிக்கை: #${o.id}`,
      emailHeading: 'புதிய டெலிவரி ஆர்டர் தயாராக உள்ளது',
      emailBody: (o) => `உங்கள் பகுதிக்கு அருகில் புதிய டெலிவரி கோரிக்கை #${o.id} வந்துள்ளது.<br>
        <strong>பார்சல் எடுக்கும் இடம்:</strong> ${o.pickupArea || o.pickupStreet || 'Indiranagar'}<br>
        <strong>டெலிவரி இடம்:</strong> ${o.dropArea || o.dropStreet || 'Koramangala'}<br>
        <strong>ஊதியம்:</strong> ₹${o.totalFare || 81}`,
      whatsapp: (o, link) => `⚡ *நியர்பை ரைடர் அறிவிப்பு*\nஉங்களுக்கு அருகில் புதிய டெலிவரி கோரிக்கை வந்துள்ளது!\nஆர்டர் எண்: #${o.id}\nபார்சல் எடுக்கும் இடம்: ${o.pickupArea || 'Indiranagar'}\nசென்றடையும் இடம்: ${o.dropArea || 'Koramangala'}\nவருமானம்: ₹${o.totalFare || 81}\nஏற்றுக்கொள்ள கிளிக் செய்யவும்: ${link}`,
      actionText: 'ஆர்டரை ஏற்றுக்கொள்'
    }
  },
  AGENT_ASSIGNED: {
    en: {
      subject: (o) => `🛵 Rider Assigned for Order #${o.id} - Nearby`,
      emailHeading: 'Delivery Partner Assigned!',
      emailBody: (o) => `Good news! <strong>${o.agentName || 'A verified rider'}</strong> has been assigned to your order #${o.id} and is heading to the pickup location.<br>
        <strong>Vehicle:</strong> ${o.agentVehicle || 'Two Wheeler'} • ★ ${o.agentRating || '4.9'} Verified`,
      whatsapp: (o, link) => `🛵 *Nearby Delivery Update*\nRider *${o.agentName || 'A verified partner'}* has been assigned to your order #${o.id} and is on the way to collect your parcel.\nTrack live: ${link}`,
      actionText: 'Track Live Delivery'
    },
    ta: {
      subject: (o) => `🛵 ஆர்டர் #${o.id}-க்கு டெலிவரி நபர் நியமிக்கப்பட்டார் - நியர்பை`,
      emailHeading: 'டெலிவரி நபர் நியமிக்கப்பட்டார்!',
      emailBody: (o) => `வணக்கம்! உங்கள் ஆர்டர் #${o.id}-க்கு <strong>${o.agentName || 'உறுதிப்படுத்தப்பட்ட ரைடர்'}</strong> நியமிக்கப்பட்டுள்ளார். கடைக்கு புறப்படுகிறார்.<br>
        <strong>வாகனம்:</strong> ${o.agentVehicle || 'Two Wheeler'}`,
      whatsapp: (o, link) => `🛵 *நியர்பை டெலிவரி தகவல்*\nஉங்கள் ஆர்டர் #${o.id}-க்கு ரைடர் *${o.agentName || 'ரைடர்'}* நியமிக்கப்பட்டுள்ளார். கடைக்குச் செல்கிறார்.\nநேரலையில் கண்காணிக்க: ${link}`,
      actionText: 'நேரலையில் காண்க'
    }
  },
  PICKED_UP: {
    en: {
      subject: (o) => `🎒 Package Picked Up - Order #${o.id} is On The Way`,
      emailHeading: 'Your Package Has Been Picked Up',
      emailBody: (o) => `Your package for Order #${o.id} was picked up and verified with security seal intact. Rider is now moving toward your doorstep.<br>
        <strong>Recipient PIN (OTP):</strong> <span style="font-family: monospace; font-size: 18px; font-weight: bold; color: #06B6D4;">${o.deliveryOtp || '******'}</span>`,
      whatsapp: (o, link) => `🎒 *Package Picked Up*\nOrder #${o.id} is collected by rider ${o.agentName || 'partner'}. Security seal verified.\nYour Doorstep OTP: *${o.deliveryOtp || '******'}*\nTrack live: ${link}`,
      actionText: 'Track Live Route'
    },
    ta: {
      subject: (o) => `🎒 பார்சல் எடுக்கப்பட்டது - ஆர்டர் #${o.id} வழியில் உள்ளது`,
      emailHeading: 'உங்கள் பார்சல் எடுக்கப்பட்டது',
      emailBody: (o) => `ஆர்டர் #${o.id}-க்கான பார்சல் சீல் சரிபார்க்கப்பட்டு எடுக்கப்பட்டது. ரைடர் உங்கள் முகவரிக்கு புறப்பட்டுவிட்டார்.<br>
        <strong>பாதுகாப்பு OTP:</strong> <span style="font-family: monospace; font-size: 18px; font-weight: bold; color: #06B6D4;">${o.deliveryOtp || '******'}</span>`,
      whatsapp: (o, link) => `🎒 *பார்சல் எடுக்கப்பட்டது*\nஆர்டர் #${o.id} எடுக்கப்பட்டு வழியில் உள்ளது.\nஉங்கள் டெலிவரி OTP: *${o.deliveryOtp || '******'}*\nநேரலையில் காண்க: ${link}`,
      actionText: 'வழியைப் பார்க்க'
    }
  },
  OUT_FOR_DELIVERY: {
    en: {
      subject: (o) => `🚀 Out for Delivery - Rider Arriving Soon for #${o.id}`,
      emailHeading: 'Out for Delivery (Live GPS Active)',
      emailBody: (o) => `Order #${o.id} is now out for delivery! Real-time GPS broadcasting is active. Please have your 6-digit delivery PIN ready upon arrival.<br>
        <strong>Delivery PIN:</strong> <span style="font-family: monospace; font-size: 18px; font-weight: bold; color: #06B6D4;">${o.deliveryOtp || '******'}</span>`,
      whatsapp: (o, link) => `🚀 *Out for Delivery*\nOrder #${o.id} is arriving soon! Real-time GPS active.\nDoorstep Handover OTP: *${o.deliveryOtp || '******'}*\nLive Map: ${link}`,
      actionText: 'View Live GPS Map'
    },
    ta: {
      subject: (o) => `🚀 டெலிவரிக்கு வருகிறது - ஆர்டர் #${o.id}`,
      emailHeading: 'டெலிவரிக்கு வருகிறது (நேரலை ஜிபிஎஸ் செயலில் உள்ளது)',
      emailBody: (o) => `ஆர்டர் #${o.id} உங்கள் இல்லத்தை நோக்கி வருகிறது! நேரலை ஜிபிஎஸ் இயங்குகிறது.<br>
        <strong>டெலிவரி OTP:</strong> <span style="font-family: monospace; font-size: 18px; font-weight: bold; color: #06B6D4;">${o.deliveryOtp || '******'}</span>`,
      whatsapp: (o, link) => `🚀 *டெலிவரிக்கு வருகிறது*\nஆர்டர் #${o.id} விரைவில் உங்களை வந்தடையும்!\nடெலிவரி OTP: *${o.deliveryOtp || '******'}*\nநேரலை வரைபடம்: ${link}`,
      actionText: 'நேரலை வரைபடம்'
    }
  },
  DELIVERED: {
    en: {
      subject: (o) => `✓ Order #${o.id} Delivered Successfully - Nearby`,
      emailHeading: 'Package Delivered Successfully!',
      emailBody: (o) => `Your package for Order #${o.id} was handed over and confirmed with recipient verification code.<br>
        <strong>Total Amount:</strong> ₹${o.totalFare || 81} (${o.paymentMethod || 'COD'})<br>
        Thank you for delivering with Nearby!`,
      whatsapp: (o, link) => `✓ *Order Delivered Successfully*\nOrder #${o.id} has been delivered safely.\nAmount: ₹${o.totalFare || 81}\nThank you for choosing Nearby! Rate service: ${link}`,
      actionText: 'Rate Your Experience'
    },
    ta: {
      subject: (o) => `✓ ஆர்டர் #${o.id} வெற்றிகரமாக டெலிவரி செய்யப்பட்டது`,
      emailHeading: 'பார்சல் வெற்றிகரமாக டெலிவரி செய்யப்பட்டது!',
      emailBody: (o) => `ஆர்டர் #${o.id} சரிபார்க்கப்பட்டு உங்களிடம் ஒப்படைக்கப்பட்டது.<br>
        <strong>மொத்த கட்டணம்:</strong> ₹${o.totalFare || 81} (${o.paymentMethod || 'COD'})<br>
        நியர்பை சேவையைப் பயன்படுத்தியதற்கு நன்றி!`,
      whatsapp: (o, link) => `✓ *டெலிவரி முடிந்தது*\nஆர்டர் #${o.id} வெற்றிகரமாக ஒப்படைக்கப்பட்டது.\nகட்டணம்: ₹${o.totalFare || 81}\nநியர்பை சேவைக்கு மதிப்பீடு தர: ${link}`,
      actionText: 'கருத்து பதிவு செய்'
    }
  },
  CANCELLED: {
    en: {
      subject: (o) => `❌ Order #${o.id} Cancelled`,
      emailHeading: 'Delivery Order Cancelled',
      emailBody: (o) => `Order #${o.id} has been cancelled.<br>
        <strong>Reason:</strong> ${o.cancellationReason || 'Cancelled by customer'}<br>
        ${o.paymentStatus === 'PAID' ? 'Your refund has been initiated to original payment source.' : ''}`,
      whatsapp: (o, link) => `❌ *Order Cancelled*\nOrder #${o.id} was cancelled.\nReason: ${o.cancellationReason || 'Cancelled by customer'}\nDetails: ${link}`,
      actionText: 'View Order Details'
    },
    ta: {
      subject: (o) => `❌ ஆர்டர் #${o.id} ரத்து செய்யப்பட்டது`,
      emailHeading: 'டெலிவரி ஆர்டர் ரத்து செய்யப்பட்டது',
      emailBody: (o) => `ஆர்டர் #${o.id} ரத்து செய்யப்பட்டுள்ளது.<br>
        <strong>காரணம்:</strong> ${o.cancellationReason || 'வாடிக்கையாளரால் ரத்து செய்யப்பட்டது'}<br>
        ${o.paymentStatus === 'PAID' ? 'பணம் செலுத்தியிருந்தால் ரீஃபண்ட் தொடங்கப்பட்டுள்ளது.' : ''}`,
      whatsapp: (o, link) => `❌ *ஆர்டர் ரத்து*\nஆர்டர் #${o.id} ரத்து செய்யப்பட்டது.\nகாரணம்: ${o.cancellationReason || 'வாடிக்கையாளரால் ரத்து செய்யப்பட்டது'}\nவிவரங்கள்: ${link}`,
      actionText: 'விவரங்களை காண்க'
    }
  }
};

/**
 * Send WhatsApp Message via Meta Cloud API or Twilio
 */
async function sendWhatsAppMessage(recipientPhone, messageBody) {
  if (!recipientPhone) return { sent: false, reason: 'NO_PHONE' };

  const cleanPhone = recipientPhone.replace(/\D/g, '');
  const formattedPhone = cleanPhone.startsWith('91') && cleanPhone.length === 12
    ? cleanPhone
    : (cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone);

  // 1. Meta WhatsApp Business Cloud API
  const metaToken = process.env.WHATSAPP_ACCESS_TOKEN || process.env.WHATSAPP_TOKEN;
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (metaToken && metaPhoneId) {
    try {
      const url = `https://graph.facebook.com/v19.0/${metaPhoneId}/messages`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${metaToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: formattedPhone,
          type: 'text',
          text: { body: messageBody }
        })
      });

      const data = await res.json();
      if (res.ok) {
        console.log(`📱 [WhatsApp Sent via Meta] To: ${formattedPhone} | MsgId: ${data.messages?.[0]?.id}`);
        return { sent: true, provider: 'meta', messageId: data.messages?.[0]?.id };
      } else {
        console.warn(`[WhatsApp Meta Error]:`, data.error?.message || data);
        return { sent: false, error: data.error?.message };
      }
    } catch (err) {
      console.warn('WhatsApp Meta dispatch error:', err.message);
      return { sent: false, error: err.message };
    }
  }

  // 2. Twilio WhatsApp API Fallback
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM || '+14155238886';

  if (twilioSid && twilioToken) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const params = new URLSearchParams();
      params.append('From', `whatsapp:${twilioFrom}`);
      params.append('To', `whatsapp:+${formattedPhone}`);
      params.append('Body', messageBody);

      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      });

      const data = await res.json();
      if (res.ok) {
        console.log(`📱 [WhatsApp Sent via Twilio] To: +${formattedPhone} | SID: ${data.sid}`);
        return { sent: true, provider: 'twilio', messageId: data.sid };
      } else {
        console.warn(`[WhatsApp Twilio Error]:`, data.message);
        return { sent: false, error: data.message };
      }
    } catch (err) {
      console.warn('WhatsApp Twilio dispatch error:', err.message);
      return { sent: false, error: err.message };
    }
  }

  // If no credentials configured: log clearly without failing order
  console.log(`ℹ️ [WhatsApp Service] Note: WHATSAPP_ACCESS_TOKEN or TWILIO credentials are not configured in environment.`);
  console.log(`   Simulated notification to +${formattedPhone}:\n   "${messageBody.replace(/\n/g, ' ')}"`);
  return { sent: false, reason: 'CREDENTIALS_NOT_CONFIGURED', mock: true };
}

/**
 * Send HTML Email Notification via Nodemailer
 */
async function sendEmailNotification(recipientEmail, subject, heading, bodyHtml, actionText, actionLink) {
  if (!recipientEmail) return { sent: false, reason: 'NO_EMAIL' };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${subject}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; margin: 0; padding: 20px; }
        .card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .header { background: #06B6D4; padding: 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 20px; font-weight: 800; }
        .content { padding: 28px 24px; color: #1e293b; line-height: 1.6; font-size: 14px; }
        .btn { display: inline-block; background: #06B6D4; color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 13px; padding: 12px 28px; border-radius: 10px; margin-top: 20px; }
        .footer { padding: 16px 24px; text-align: center; color: #94a3b8; font-size: 11px; border-top: 1px solid #f1f5f9; background: #fafafa; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>Nearby Hyperlocal Delivery</h1>
        </div>
        <div class="content">
          <h2 style="font-size: 16px; color: #0f172a; margin-top: 0;">${heading}</h2>
          <div>${bodyHtml}</div>
          ${actionLink ? `<a href="${actionLink}" class="btn">${actionText || 'Open Application'}</a>` : ''}
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Nearby Delivery Platform. All rights reserved.
        </div>
      </div>
    </body>
    </html>
  `;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || '"Nearby Platform" <no-reply@nearby.in>',
        to: recipientEmail,
        subject,
        html
      });
      console.log(`📧 [Email Sent via SMTP] To: ${recipientEmail} | Subject: "${subject}"`);
      return { sent: true, mode: 'smtp' };
    } catch (err) {
      console.warn(`[Email SMTP Error]:`, err.message);
      return { sent: false, error: err.message };
    }
  }

  console.log(`ℹ️ [Email Service] Note: SMTP_USER/SMTP_PASS not configured. Simulated email to ${recipientEmail}: "${subject}"`);
  return { sent: false, reason: 'SMTP_NOT_CONFIGURED', mock: true };
}

/**
 * Universal Dispatcher: Dispatches Milestones across Email and WhatsApp
 * based on user preferences and language.
 */
export const dispatchOrderNotification = async (orderOrOptions, maybeEventType, maybeRecipientUserId = null) => {
  let order, eventType, recipientUserId;
  if (orderOrOptions && orderOrOptions.order) {
    order = orderOrOptions.order;
    eventType = orderOrOptions.eventType;
    recipientUserId = orderOrOptions.recipientUserId || maybeRecipientUserId;
  } else {
    order = orderOrOptions;
    eventType = maybeEventType;
    recipientUserId = maybeRecipientUserId;
  }

  if (!order) return { success: false, reason: 'NO_ORDER' };

  try {
    const targetUserId = recipientUserId || order.customerId;
    const user = await User.findOne({ id: targetUserId }).lean();
    if (!user) return { success: false, reason: 'USER_NOT_FOUND' };

    const preference = user.notificationChannelPreference || 'BOTH';
    if (preference === 'NONE') {
      return { success: true, skipped: true, reason: 'USER_DISABLED_NOTIFICATIONS' };
    }

    const lang = user.preferredLanguage === 'ta' ? 'ta' : 'en';
    const templates = NOTIFICATION_TEMPLATES[eventType]?.[lang] || NOTIFICATION_TEMPLATES[eventType]?.en;

    if (!templates) {
      return { success: false, reason: 'NO_TEMPLATE_FOR_EVENT' };
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const trackingLink = `${frontendUrl}/customer/tracking?id=${order.id}`;

    const results = {};

    // 1. Email Dispatch (if preference is EMAIL or BOTH)
    if ((preference === 'EMAIL' || preference === 'BOTH') && user.email) {
      const subject = templates.subject(order);
      const heading = templates.emailHeading;
      const bodyHtml = templates.emailBody(order);
      const actionText = templates.actionText;

      results.email = await sendEmailNotification(
        user.email,
        subject,
        heading,
        bodyHtml,
        actionText,
        trackingLink
      );
    }

    // 2. WhatsApp Dispatch (if preference is WHATSAPP or BOTH)
    const phone = user.whatsappNumber || user.phone || order.customerPhone;
    if ((preference === 'WHATSAPP' || preference === 'BOTH') && phone) {
      const whatsappText = templates.whatsapp(order, trackingLink);
      results.whatsapp = await sendWhatsAppMessage(phone, whatsappText);
    }

    return { success: true, results };
  } catch (err) {
    console.error('External notification dispatch error:', err);
    return { success: false, error: err.message };
  }
};

/**
 * Notify all eligible active delivery agents when a new order is placed
 */
export const notifyAgentsOfNewOrder = async (order) => {
  if (!order || !['PLACED', 'CONFIRMED', 'SEARCHING'].includes(order.status)) return;

  try {
    // Find active approved online delivery agents
    const agents = await User.find({
      $or: [{ role: 'agent' }, { roles: 'agent' }],
      isVerified: true,
      isActive: true,
      isOnline: true,
      id: { $ne: order.customerId } // Never notify creator (prevents self-dispatch notice)
    }).limit(10).lean();

    if (!agents.length) return;

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const radarLink = `${frontendUrl}/agent/radar`;

    for (const agent of agents) {
      const pref = agent.notificationChannelPreference || 'BOTH';
      if (pref === 'NONE') continue;

      const lang = agent.preferredLanguage === 'ta' ? 'ta' : 'en';
      const template = NOTIFICATION_TEMPLATES.NEW_DISPATCH_AVAILABLE[lang] || NOTIFICATION_TEMPLATES.NEW_DISPATCH_AVAILABLE.en;

      if ((pref === 'EMAIL' || pref === 'BOTH') && agent.email) {
        sendEmailNotification(
          agent.email,
          template.subject(order),
          template.emailHeading,
          template.emailBody(order),
          template.actionText,
          radarLink
        ).catch(() => {});
      }

      const phone = agent.whatsappNumber || agent.phone;
      if ((pref === 'WHATSAPP' || pref === 'BOTH') && phone) {
        const text = template.whatsapp(order, radarLink);
        sendWhatsAppMessage(phone, text).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('Notice broadcasting to agents:', err.message);
  }
};
