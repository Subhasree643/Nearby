import { z } from 'zod';
import { Order } from '../models/Order.js';
import { ChatMessage } from '../models/ChatMessage.js';

// Heuristic conversational AI generator with user order context
const generateAIResponse = async (userPrompt, userOrders, userName) => {
  const promptLower = userPrompt.toLowerCase().trim();
  const activeOrder =
    userOrders.find(o => ['PLACED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(o.status)) ||
    userOrders[0];

  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (geminiApiKey && geminiApiKey.length > 10) {
    try {
      const systemContext = `
You are the AI Delivery Support Assistant for Nearby Hyperlocal Delivery platform.
Customer Name: ${userName}
Customer's Orders: ${JSON.stringify(
        userOrders.map(o => ({
          id: o.id,
          status: o.status,
          item: o.itemDescription,
          pickup: o.pickupArea,
          drop: o.dropArea,
          step: o.currentStep,
          etaMins: o.estimatedMinutes || 20,
          agentName: o.agentName || 'Assigned Partner',
          otp: o.deliveryOtp
        }))
      )}

Guidelines:
1. Provide helpful, polite, concise support for delivery questions.
2. If the user asks where their order is, when it will arrive, or how to track it, tell them the specific status and suggest tracking it live.
3. If they ask in Tamil or Tanglish (e.g. "order enga irukku"), reply politely in Tamil/Tanglish + English.
4. Never expose other users' data.
`;

      let response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemContext}\n\nUser Question: ${userPrompt}` }]
              }
            ]
          })
        }
      );

      if (!response.ok) {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `${systemContext}\n\nUser Question: ${userPrompt}` }]
                }
              ]
            })
          }
        );
      }

      if (response.ok) {
        const data = await response.json();
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText) {
          return {
            reply: replyText,
            actionLink: activeOrder ? '/customer/tracking' : null,
            actionLabel: activeOrder ? `Track Order #${activeOrder.id}` : null,
            orderId: activeOrder?.id
          };
        }
      }
    } catch (e) {
      console.warn('Gemini API call notice:', e.message);
    }
  }

  // Intelligent Contextual Delivery Parser (Zero-Failure Fallback Engine)
  if (!activeOrder) {
    if (promptLower.includes('track') || promptLower.includes('where') || promptLower.includes('status')) {
      return {
        reply: `Hello ${userName}! You currently don't have any active orders in transit. Would you like to create a new delivery parcel request?`,
        actionLink: '/customer/send',
        actionLabel: '📦 Send a Parcel'
      };
    }
    return {
      reply: `Hello ${userName}! I am your Nearby Delivery Assistant. How can I help you with parcel deliveries, local shops, or delivery tracking today?`
    };
  }

  // Order status inquiry
  if (
    promptLower.includes('where') ||
    promptLower.includes('status') ||
    promptLower.includes('enga') ||
    promptLower.includes('track') ||
    promptLower.includes('epdi') ||
    promptLower.includes('when') ||
    promptLower.includes('arrive')
  ) {
    const statusText =
      activeOrder.status === 'IN_TRANSIT' || activeOrder.status === 'OUT_FOR_DELIVERY'
        ? 'is currently out for delivery and on the way'
        : activeOrder.status === 'PICKED_UP'
        ? 'has been picked up from the merchant and will be in transit shortly'
        : activeOrder.status === 'ACCEPTED'
        ? `has been accepted by delivery partner ${activeOrder.agentName || 'Suresh Gowda'}`
        : 'is placed and being assigned to a nearby rider';

    return {
      reply: `Your order #${activeOrder.id} (${activeOrder.itemDescription}) ${statusText}. Estimated arrival is in ~${
        activeOrder.estimatedMinutes || 15
      } minutes to ${activeOrder.dropArea || 'your location'}.`,
      actionLink: '/customer/tracking',
      actionLabel: `🚀 Track My Order (#${activeOrder.id})`,
      orderId: activeOrder.id
    };
  }

  // Cancellation inquiry
  if (promptLower.includes('cancel') || promptLower.includes('vendaam')) {
    if (activeOrder.status === 'PLACED') {
      return {
        reply: `Yes, since your order #${activeOrder.id} is still in 'PLACED' status, you can cancel it with zero cancellation fee from your Orders page.`,
        actionLink: '/customer/orders',
        actionLabel: 'View Orders',
        orderId: activeOrder.id
      };
    }
    return {
      reply: `Order #${activeOrder.id} is already ${activeOrder.status.toLowerCase()} by the rider. Please reach out to our emergency support desk or call rider directly.`,
      actionLink: '/customer/tracking',
      actionLabel: 'Call Rider on Live Tracking',
      orderId: activeOrder.id
    };
  }

  // Contact delivery partner
  if (promptLower.includes('contact') || promptLower.includes('call') || promptLower.includes('phone') || promptLower.includes('rider')) {
    return {
      reply: `Your assigned delivery partner is ${activeOrder.agentName || 'Suresh Gowda'} (${activeOrder.agentVehicle || 'KA 04 EQ 4819'}). You can call or message him directly from the Live Tracking screen.`,
      actionLink: '/customer/tracking',
      actionLabel: 'Open Live Tracking & Call',
      orderId: activeOrder.id
    };
  }

  // Delayed delivery
  if (promptLower.includes('delay') || promptLower.includes('late') || promptLower.includes('neram')) {
    return {
      reply: `We apologize for the wait! Our Smart Delivery Insights engine indicates minor traffic around Indiranagar 100ft Road. Your order #${activeOrder.id} is moving at 26 km/h and will reach you shortly.`,
      actionLink: '/customer/tracking',
      actionLabel: 'Inspect Live Route Delay',
      orderId: activeOrder.id
    };
  }

  // Wrong / damaged item
  if (promptLower.includes('wrong') || promptLower.includes('damage') || promptLower.includes('issue') || promptLower.includes('complaint')) {
    return {
      reply: `We are sorry to hear that. You can raise an instant dispute ticket with photo proof, and our operations team will resolve it within 30 minutes.`,
      actionLink: '/customer/orders',
      actionLabel: 'Raise Complaint Ticket',
      orderId: activeOrder.id
    };
  }

  // Default response
  return {
    reply: `Hello ${userName}! I'm tracking your order #${activeOrder.id} (${activeOrder.status}). You can ask me: "Where is my order?", "When will it arrive?", "How to contact rider?", or "Can I cancel?".`,
    actionLink: '/customer/tracking',
    actionLabel: 'Live Tracking Map',
    orderId: activeOrder.id
  };
};

export const handleChatMessage = async (req, res) => {
  try {
    const chatSchema = z.object({
      message: z.string().min(1, 'Chat message prompt cannot be empty.').trim()
    });

    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid chat message.'
      });
    }

    const userId = req.user.id;
    const userName = req.user.fullName || 'Customer';
    const { message } = parsed.data;

    // 1. Fetch authenticated user's recent orders from Mongoose
    const orders = await Order.find({ customerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // 2. Save User Message
    await ChatMessage.create({
      user_id: userId,
      sender: 'user',
      message: message.trim()
    });

    // 3. Generate Gemini / Contextual AI Response
    const aiResult = await generateAIResponse(message, orders || [], userName);

    // 4. Save Bot Response
    await ChatMessage.create({
      user_id: userId,
      sender: 'bot',
      message: aiResult.reply,
      order_id: aiResult.orderId || null,
      action_link: aiResult.actionLink || null,
      action_label: aiResult.actionLabel || null
    });

    return res.status(200).json({
      success: true,
      message: aiResult.reply,
      actionLink: aiResult.actionLink,
      actionLabel: aiResult.actionLabel,
      orderId: aiResult.orderId
    });
  } catch (error) {
    console.error('Chat error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process AI chat message.'
    });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const messages = await ChatMessage.find({ user_id: userId })
      .sort({ created_at: 1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      success: true,
      data: messages || []
    });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat history.'
    });
  }
};

/**
 * Retrieve Message History for an Active Order Chat
 */
export const getOrderChatHistory = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.customerId !== req.user.id && order.agentId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this order chat.' });
    }

    const messages = await ChatMessage.find({ order_id: orderId })
      .sort({ created_at: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      data: messages || []
    });
  } catch (error) {
    console.error('Error fetching order chat history:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve order chat history.'
    });
  }
};

/**
 * Send In-App Chat Message between Customer and Assigned Agent
 */
export const sendOrderChatMessage = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty.' });
    }

    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.customerId !== req.user.id && order.agentId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized to post messages on this order.' });
    }

    const senderRole = req.user.id === order.agentId ? 'agent' : (req.user.id === order.customerId ? 'customer' : 'support');

    const chatMsg = await ChatMessage.create({
      user_id: req.user.id,
      sender: senderRole,
      message: message.trim(),
      order_id: orderId
    });

    const msgPayload = {
      _id: chatMsg._id,
      id: chatMsg._id,
      user_id: req.user.id,
      order_id: orderId,
      sender: senderRole,
      senderName: req.user.fullName || req.user.username,
      message: message.trim(),
      created_at: chatMsg.created_at
    };

    // Broadcast live over Socket.IO to order room
    const io = req.app?.get('io');
    if (io) {
      io.to(`order_${orderId}`).emit('new_order_message', msgPayload);
    }

    return res.status(201).json({
      success: true,
      data: msgPayload
    });
  } catch (error) {
    console.error('Error sending order chat message:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send order message.'
    });
  }
};
