import React, { useState } from 'react';
import { X } from 'lucide-react';
import { type StaffId, STAFF_COLORS, getStaffMember } from '../../data/staffBriefing';
import { marketSectionLabelClass, staffAvatarStyle } from './designSystem';
import { supabase } from '../../lib/supabase';

interface HireModalProps {
  isOpen: boolean;
  staffId: StaffId;
  onClose: () => void;
}

export const HireModal: React.FC<HireModalProps> = ({ isOpen, staffId, onClose }) => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const staff = getStaffMember(staffId);
  const color = STAFF_COLORS[staffId];

  if (!isOpen || !staff) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const { error: insertError } = await supabase
        .from('waitlist')
        .insert({
          email,
          source: `staff_${staffId}`,
        });

      if (insertError) {
        // Handle duplicate email gracefully
        if (insertError.code === '23505') {
          setSubmitted(true); // Already on waitlist, show success anyway
        } else {
          console.error('Waitlist signup error:', insertError);
          setError('Failed to join waitlist. Please try again.');
        }
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      console.error('Waitlist signup error:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-[420px] rounded-[24px] border border-[#222222] bg-[#141414] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#222222] bg-[#111111] text-[#888888] transition-colors duration-150 hover:text-[#F0F0F0]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 inline-flex items-center gap-3 rounded-full border px-3 py-2" style={{ ...staffAvatarStyle(color), borderRadius: 9999 }}>
          <div className="h-2 w-2 rounded-full" style={{ background: color }} />
          <span className={marketSectionLabelClass} style={{ color }}>{staff.role}</span>
        </div>

        {!submitted ? (
          <>
            <h2 className="text-[24px] font-[700] tracking-[-0.02em] text-[#F0F0F0]">Staff subscriptions launch with Season 2.</h2>
            <p className="mt-3 text-[14px] leading-6 text-[#888888]">Get early access — join the waitlist.</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                disabled={isSubmitting}
                className="w-full rounded-xl border border-[#222222] bg-[#111111] px-4 py-3 text-[14px] text-[#F0F0F0] outline-none transition-colors duration-150 focus:border-[#2A2A2A] disabled:opacity-50"
              />

              {error && (
                <p className="text-[12px] text-[#FF4757]">{error}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl py-3 text-[11px] font-[700] uppercase tracking-[0.1em] text-[#0D0D0D] transition-all duration-150 hover:brightness-110 disabled:opacity-50"
                style={{ background: color }}
              >
                {isSubmitting ? 'Joining...' : 'Join Waitlist'}
              </button>
            </form>

            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full py-2 text-[13px] text-[#888888] transition-colors duration-150 hover:text-[#F0F0F0]"
            >
              Not now
            </button>
          </>
        ) : (
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full" style={staffAvatarStyle(color)}>
              <span className="text-[26px]" style={{ color }}>✓</span>
            </div>
            <h3 className="text-[20px] font-[700] text-[#F0F0F0]">You're on the list</h3>
            <p className="mt-3 text-[14px] leading-6 text-[#888888]">We’ll notify you when {staff.name} is available.</p>
          </div>
        )}
      </div>
    </div>
  );
};
