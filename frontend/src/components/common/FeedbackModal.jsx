import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Star, X, CheckCircle2, Sparkles } from 'lucide-react';
export const FeedbackModal = ({ isOpen, onClose, orderId, targetName = 'Nearby Service', category = 'APP' }) => {
    const { showToast, rateDelivery } = useApp();
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [selectedTags, setSelectedTags] = useState([]);
    const [submitted, setSubmitted] = useState(false);
    if (!isOpen)
        return null;
    const availableTags = [
        '⚡ Super Fast Delivery',
        '🛡️ Safe OTP Handover',
        '💼 Professional Rider',
        '💰 Transparent Pricing',
        '📱 Clean App Experience',
        '🍲 Hot & Spill-Free Food',
        '🔄 Smooth Multi-Stop Errand'
    ];
    const toggleTag = (tag) => {
        setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        if (orderId) {
            rateDelivery(orderId, rating, comment);
        }
        setSubmitted(true);
        showToast('success', 'Thank you for your valuable feedback!', 'Feedback Submitted ⭐');
        setTimeout(() => {
            setSubmitted(false);
            setComment('');
            setSelectedTags([]);
            onClose();
        }, 1200);
    };
    return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1F222B] w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-2xl p-6 text-slate-900 dark:text-white relative transition-colors">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#12141A] transition-colors cursor-pointer">
          <X className="w-5 h-5"/>
        </button>

        {submitted ? (<div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8"/>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Feedback Received!</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your rating helps us keep Nearby fast, verified, and reliable.
            </p>
          </div>) : (<form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 text-xs font-bold uppercase tracking-wider mb-1.5 border border-cyan-500/20">
                <Sparkles className="w-3.5 h-3.5"/>
                <span>Rate Your Experience</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                How was your experience with {targetName}?
              </h3>
              {orderId && (<p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Order Reference: <strong className="font-mono text-cyan-500 dark:text-cyan-400">{orderId}</strong>
                </p>)}
            </div>

            {/* Star Rating */}
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (<button type="button" key={star} onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} onClick={() => setRating(star)} className="p-1 cursor-pointer transform hover:scale-110 transition-transform">
                  <Star className={`w-8 h-8 ${(hoverRating || rating) >= star
                    ? 'fill-cyan-400 text-cyan-400 drop-shadow-md'
                    : 'text-slate-300 dark:text-slate-700'}`}/>
                </button>))}
            </div>

            {/* Quick Feedback Tags */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
                What went well?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (<button type="button" key={tag} onClick={() => toggleTag(tag)} className={`text-xs px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${isSelected
                        ? 'bg-cyan-500 text-white font-bold border-cyan-500 shadow-cyan-glow'
                        : 'bg-slate-50 dark:bg-[#12141A] text-slate-700 dark:text-[#E2E8F0] border-slate-200 dark:border-[#2E3340] hover:border-cyan-400'}`}>
                      {tag}
                    </button>);
            })}
              </div>
            </div>

            {/* Comments Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
                Any suggestions or comments?
              </label>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write your review or feedback here..." rows={3} className="w-full bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-500"/>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-[#12141A] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-xl shadow-cyan-glow transition-all cursor-pointer">
                Submit Feedback
              </button>
            </div>
          </form>)}
      </div>
    </div>);
};
