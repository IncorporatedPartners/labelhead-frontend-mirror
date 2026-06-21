import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { SpecialistFace } from './SpecialistFace';
import {
  SPECIALISTS,
  STAFF_PASS_PRICE,
  PRESS_ROOM,
  STAFF_FRAMING,
  STAFF_DISCLOSURE,
} from '../../data/staffPass';

/**
 * Staff page — STOREFRONT state (FE-05-R1 §4, free / no pass).
 *
 * The job: meet your potential front office, understand what they do, subscribe. Apple
 * product-page feel — one idea per scroll, spacious, persuasive without density. §5 acceptance:
 * a free user understands "what is this page and what would I get" in one screen. Four faces,
 * one teaser each, ONE price — never four feature lists. No HQ metric cards here (they're not
 * your furniture until you have staff). Honest copy: you don't HAVE staff yet — you hire them.
 */
interface StaffStorefrontProps {
  onGetStaffPass?: () => void;
  onGetPressRoom?: () => void;
}

export const StaffStorefront: React.FC<StaffStorefrontProps> = ({ onGetStaffPass, onGetPressRoom }) => {
  return (
    <div className="mx-auto w-full max-w-[920px] px-6 py-12 md:py-16">
      {/* Hero — one clear value statement */}
      <div className="text-center">
        <div className="text-[11px] font-[700] uppercase tracking-[0.2em]" style={{ color: '#00E5FF' }}>
          Staff Pass
        </div>
        <h1
          className="mt-3 text-[32px] font-[800] leading-[1.1] tracking-[-0.02em] text-text-heading md:text-[44px]"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          Hire your front office.
        </h1>
        <p className="mx-auto mt-4 max-w-[560px] text-[15px] leading-[1.6] text-text-muted">
          Four specialists read the field so you make sharper calls. {STAFF_FRAMING}
        </p>
      </div>

      {/* The four specialists — greyed faces, one teaser each */}
      <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
        {SPECIALISTS.map((s) => (
          <SpecialistFace key={s.id} specialist={s} entitled={false} size={72} showIdentity showTeaser />
        ))}
      </div>

      {/* ONE price, ONE door */}
      <div
        className="mt-14 flex flex-col items-center gap-4 border border-border-default px-6 py-8 text-center"
        style={{ background: 'rgba(0,229,255,0.03)' }}
      >
        <div className="text-[13px] font-[600] uppercase tracking-[0.12em] text-text-metadata">
          One pass · Jordan + Marcus live now
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-[34px] font-[800] tabular-nums text-text-heading" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
            {STAFF_PASS_PRICE.split('/')[0]}
          </span>
          <span className="text-[14px] text-text-muted">/mo</span>
        </div>
        <button
          type="button"
          onClick={onGetStaffPass}
          className="mt-1 inline-flex items-center gap-2 bg-[#00E5FF] px-6 py-3 text-[14px] font-[700] uppercase tracking-[0.08em] text-black transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          Unlock Jordan + Marcus <ArrowRight size={16} strokeWidth={2.5} />
        </button>
        <p className="max-w-[440px] text-[12px] leading-[1.55] text-text-metadata">
          Market Intel + Trend Forecaster are included in your pass and ship next — never points, score, or standing.
        </p>
      </div>

      {/* Press Room — a SEPARATE product, clearly distinct (never implied by the Staff Pass) */}
      <div className="mt-10 flex flex-col items-start justify-between gap-4 border border-border-subtle px-6 py-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Lock size={13} style={{ color: 'rgba(234,234,234,0.4)' }} />
          <div>
            <div className="text-[14px] font-[700] text-text-heading" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
              {PRESS_ROOM.name}
              <span className="ml-2 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Separate product</span>
            </div>
            <p className="mt-1 max-w-[440px] text-[12px] leading-[1.5] text-text-muted">{PRESS_ROOM.teaser}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGetPressRoom}
          className="inline-flex shrink-0 items-center gap-2 border border-border-default px-4 py-2.5 text-[12px] font-[700] uppercase tracking-[0.08em] text-text-heading transition-colors duration-150 hover:border-border-hover active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          {PRESS_ROOM.price}
        </button>
      </div>

      {/* Named-human disclosure slot (§3 / §9.3) — renders only once legal/brand fills it. */}
      {STAFF_DISCLOSURE && (
        <p className="mt-8 text-center text-[11px] leading-[1.5] text-text-metadata">{STAFF_DISCLOSURE}</p>
      )}
    </div>
  );
};
