import React from 'react';
import { Phone, MessageSquare, Mail, MessageCircle } from 'lucide-react';
export const RealContactActions = ({ phone, email, name = 'User', orderId, roleLabel, variant = 'compact', className = '' }) => {
    if (!phone && !email)
        return null;
    const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : '';
    // Pre-formatted messages for WhatsApp and SMS
    const orderText = orderId ? `regarding Nearby Delivery Order #${orderId}` : 'regarding Nearby Hyperlocal Service';
    const waMessage = encodeURIComponent(`Hello ${name}, I am reaching out ${orderText}.`);
    const smsBody = encodeURIComponent(`Hi ${name}, update ${orderText}.`);
    const emailSubject = encodeURIComponent(`Nearby Hyperlocal - Order #${orderId || 'General Inquiry'}`);
    const emailBody = encodeURIComponent(`Hello ${name},\n\nI am contacting you ${orderText}.\n\nBest regards,\nNearby Platform`);
    if (variant === 'buttons') {
        return (<div className={`flex flex-wrap items-center gap-2 ${className}`}>
        {cleanPhone && (<>
            {/* Real Phone Call */}
            <a href={`tel:+91${cleanPhone}`} className="px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs" title={`Call ${name} (+91 ${cleanPhone})`}>
              <Phone className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400"/>
              <span>Call (+91 {cleanPhone})</span>
            </a>

            {/* Real WhatsApp Chat */}
            <a href={`https://wa.me/91${cleanPhone}?text=${waMessage}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs" title={`Chat on WhatsApp with ${name}`}>
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"/>
              <span>WhatsApp</span>
            </a>

            {/* Real SMS Native Dispatch */}
            <a href={`sms:+91${cleanPhone}?body=${smsBody}`} className="px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs" title={`Send SMS to ${name}`}>
              <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400"/>
              <span>SMS</span>
            </a>
          </>)}

        {/* Real Email Client */}
        {email && (<a href={`mailto:${email}?subject=${emailSubject}&body=${emailBody}`} className="px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs" title={`Email ${email}`}>
            <Mail className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400"/>
            <span>Email</span>
          </a>)}
      </div>);
    }
    return (<div className={`flex items-center gap-1.5 ${className}`}>
      {cleanPhone && (<>
          {/* Call */}
          <a href={`tel:+91${cleanPhone}`} className="p-2 rounded-xl bg-slate-100 hover:bg-cyan-50 dark:bg-[#12141A] dark:hover:bg-cyan-950/40 text-slate-700 hover:text-cyan-600 dark:text-slate-300 dark:hover:text-cyan-400 border border-slate-200 dark:border-[#2E3340] hover:border-cyan-400 transition-all cursor-pointer shadow-xs" title={`Direct Phone Call to ${name} (+91 ${cleanPhone})`}>
            <Phone className="w-3.5 h-3.5 text-cyan-500"/>
          </a>

          {/* WhatsApp Direct */}
          <a href={`https://wa.me/91${cleanPhone}?text=${waMessage}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-50 dark:bg-[#12141A] dark:hover:bg-emerald-950/40 text-slate-700 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 border border-slate-200 dark:border-[#2E3340] hover:border-emerald-400 transition-all cursor-pointer shadow-xs" title={`Open WhatsApp Chat with ${name} (+91 ${cleanPhone})`}>
            <MessageCircle className="w-3.5 h-3.5 text-emerald-500"/>
          </a>

          {/* Real SMS */}
          <a href={`sms:+91${cleanPhone}?body=${smsBody}`} className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-[#12141A] dark:hover:bg-blue-950/40 text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 border border-slate-200 dark:border-[#2E3340] hover:border-blue-400 transition-all cursor-pointer shadow-xs" title={`Send Real SMS to ${name}`}>
            <MessageSquare className="w-3.5 h-3.5 text-blue-500"/>
          </a>
        </>)}

      {/* Real Email */}
      {email && (<a href={`mailto:${email}?subject=${emailSubject}&body=${emailBody}`} className="p-2 rounded-xl bg-slate-100 hover:bg-purple-50 dark:bg-[#12141A] dark:hover:bg-purple-950/40 text-slate-700 hover:text-purple-600 dark:text-slate-300 dark:hover:text-purple-400 border border-slate-200 dark:border-[#2E3340] hover:border-purple-400 transition-all cursor-pointer shadow-xs" title={`Send Email to ${email}`}>
          <Mail className="w-3.5 h-3.5 text-purple-500"/>
        </a>)}
    </div>);
};
