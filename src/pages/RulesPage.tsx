import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';

const SEASON_END = 'August 23, 2026';
const SEASON_START = 'May 26, 2026';

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 style={{
    fontFamily: "'Cabinet Grotesk', sans-serif",
    fontSize: 22, fontWeight: 800, color: '#F2F0EB',
    margin: '48px 0 16px', letterSpacing: '-0.01em',
  }}>
    {children}
  </h2>
);

const Paragraph: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p style={{
    fontFamily: "'Cabinet Grotesk', sans-serif",
    fontSize: 15, color: '#888', lineHeight: 1.75, margin: '0 0 16px',
  }}>
    {children}
  </p>
);

const FAQItem: React.FC<{ q: string; children: React.ReactNode }> = ({ q, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '18px 0', cursor: 'pointer' }}
      onClick={() => setOpen(!open)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 15, fontWeight: 600, color: '#F2F0EB',
        }}>
          {q}
        </div>
        <span style={{ color: '#555', flexShrink: 0, marginLeft: 16 }}>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </div>
      {open && (
        <div style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 14, color: '#888', lineHeight: 1.7, marginTop: 12,
        }}>
          {children}
        </div>
      )}
    </div>
  );
};

const Rule: React.FC<{ num: number; children: React.ReactNode }> = ({ num, children }) => (
  <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'flex-start' }}>
    <div style={{
      flexShrink: 0,
      width: 28, height: 28, borderRadius: '50%',
      background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Cabinet Grotesk', sans-serif",
      fontSize: 12, fontWeight: 700, color: '#00E5FF', marginTop: 2,
    }}>
      {num}
    </div>
    <div style={{
      fontFamily: "'Cabinet Grotesk', sans-serif",
      fontSize: 15, color: '#888', lineHeight: 1.7,
    }}>
      {children}
    </div>
  </div>
);

export const RulesPage: React.FC = () => {
  return (
    <div style={{ background: '#0A0A0A', minHeight: '100vh' }}>
      {/* Sticky nav */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        padding: '14px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <Link to="/home" style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 13, fontWeight: 600, letterSpacing: '0.04em',
          color: '#888', textDecoration: 'none', textTransform: 'uppercase',
          display: 'inline-flex', alignItems: 'center', gap: 6,
        }}>
          <ArrowLeft size={14} /> Back
        </Link>
        <Link to="/">
          <img
            src="/brand/labelhead-logo-lockup-cropped.png"
            alt="LabelHead"
            className="hidden md:block"
            style={{ height: 20, mixBlendMode: 'screen' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </Link>
        <div style={{ width: 60 }} />
      </div>

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px 120px' }}>

        {/* Header */}
        <div style={{
          fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
          color: '#00E5FF', textTransform: 'uppercase', marginBottom: 16,
          fontFamily: "'Cabinet Grotesk', sans-serif",
        }}>
          Official Rules
        </div>
        <h1 style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 44, fontWeight: 900, color: '#F2F0EB',
          margin: '0 0 16px', lineHeight: 1.1, letterSpacing: '-0.02em',
        }}>
          LabelHead Founding Season Official Rules
        </h1>
        <p style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 14, color: '#555', marginBottom: 40,
        }}>
          Effective: {SEASON_START} · Season End: {SEASON_END} · Last updated: May 25, 2026
        </p>

        <div style={{
          padding: '16px 20px', borderRadius: 12,
          background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.2)',
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 14, fontWeight: 700, color: '#00E5FF', marginBottom: 40,
        }}>
          NO PURCHASE NECESSARY TO ENTER OR WIN. A PURCHASE WILL NOT INCREASE YOUR CHANCES OF WINNING.
          THIS IS A SKILL-BASED COMPETITION. VOID WHERE PROHIBITED.
        </div>

        {/* 1. Sponsor */}
        <SectionTitle>1. Sponsor</SectionTitle>
        <Paragraph>
          LabelHead Founding Season ("Competition") is operated by LabelHead, Inc. ("Sponsor"). Prizes are funded in advance by Sponsor and its commercial partners. Entry fees are not charged and not collected from any participant. Prize pools are not funded by participant contributions.
        </Paragraph>

        {/* 2. Eligibility */}
        <SectionTitle>2. Eligibility</SectionTitle>
        <Rule num={1}>
          Open to legal residents of the 50 United States and District of Columbia who are 18 years of age or older at time of entry.
        </Rule>
        <Rule num={2}>
          Employees of Sponsor, its affiliates, subsidiaries, prize suppliers, and advertising and promotion agencies, and members of their immediate families (spouse, parents, children, and siblings and their respective spouses) are not eligible.
        </Rule>
        <Rule num={3}>
          Participants must have a valid LabelHead account created through the official invite process. Account must be in good standing (not suspended or terminated).
        </Rule>
        <Rule num={4}>
          Void where prohibited, taxed, or restricted by law. Participants are responsible for compliance with all applicable local, state, and federal laws and regulations.
        </Rule>
        <Rule num={5}>
          Geographic restrictions: Residents of the following states may have additional eligibility restrictions due to state-specific regulations on skill-based competitions — Arizona, Arkansas, Connecticut, Delaware, Florida, Louisiana, Maryland, Montana, South Carolina, South Dakota, Tennessee. Participants in these states should consult applicable law before competing.
        </Rule>

        {/* 3. Competition Period */}
        <SectionTitle>3. Competition Period</SectionTitle>
        <Paragraph>
          The Founding Season runs from {SEASON_START} through {SEASON_END} ("Season Period"). The Season is divided into Cycles and The Daily as follows:
        </Paragraph>
        <div style={{
          borderRadius: 12, overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.06)', marginBottom: 24,
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#111' }}>
                {['Tier', 'Duration', 'Reset'].map(h => (
                  <th key={h} style={{
                    padding: '12px 16px', textAlign: 'left',
                    fontSize: 10, letterSpacing: '0.08em',
                    color: '#555', fontWeight: 700, textTransform: 'uppercase',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { tier: 'The Daily', dur: '24 hours', reset: 'Daily' },
                { tier: 'Cycle', dur: '7 days', reset: 'Monday 00:00 UTC' },
                { tier: 'Season', dur: 'Defined season period', reset: 'None - cumulative' },
              ].map((r, i) => (
                <tr key={r.tier} style={{ borderTop: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                  <td style={{ padding: '12px 16px', color: '#00E5FF', fontWeight: 700 }}>{r.tier}</td>
                  <td style={{ padding: '12px 16px', color: '#888' }}>{r.dur}</td>
                  <td style={{ padding: '12px 16px', color: '#888' }}>{r.reset}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paragraph>
          Prize-pool figures are published only after sponsor confirmation is complete. Prize pools are funded in advance and are not funded by participant entry fees.
        </Paragraph>

        {/* 4. How to Enter */}
        <SectionTitle>4. How to Enter</SectionTitle>
        <Paragraph>
          To enter a competition period, a participant must: (1) hold a valid LabelHead account; (2) sign at least one artist to their roster before the applicable roster lock time; and (3) maintain an active roster during the competition period. There is no purchase or payment required to enter. Entry is free.
        </Paragraph>
        <Paragraph>
          Rosters lock every Monday at 00:00 UTC. Participants may modify their roster at any time before the lock. After the lock, the roster is fixed for the remainder of the Cycle. Cycle Locks are synchronized globally — no geographic timezone provides an advantage.
        </Paragraph>

        {/* 5. Scoring — Skill-Based Determination */}
        <SectionTitle>5. Scoring — Skill-Based Determination of Winners</SectionTitle>
        <Paragraph>
          LabelHead is a skill-based competition. Winners are determined entirely by participant performance, not by chance. Scores are computed from the following objective metrics derived from real, third-party streaming data (Last.fm and Spotify):
        </Paragraph>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24,
        }}>
          {[
            { name: 'Acceleration', weight: '40%', color: '#00E5FF', desc: 'Rate of audience growth vs. prior 4-cycle baseline' },
            { name: 'Cultural Gravity', weight: '35%', color: '#F59E0B', desc: 'Narrative weight — sustained cultural pull across coverage' },
            { name: 'Longevity', weight: '25%', color: '#8B5CF6', desc: 'Sustained heat across consecutive scoring cycles' },
          ].map(c => (
            <div key={c.name} style={{
              background: '#111', border: `1px solid ${c.color}22`,
              borderRadius: 10, padding: '16px 14px', textAlign: 'center',
            }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
                color: c.color, marginBottom: 6, textTransform: 'uppercase',
                fontFamily: "'Cabinet Grotesk', sans-serif",
              }}>
                {c.name}
              </div>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 24, fontWeight: 800, color: '#F2F0EB', marginBottom: 8,
              }}>
                {c.weight}
              </div>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 11, color: '#666', lineHeight: 1.4,
              }}>
                {c.desc}
              </div>
            </div>
          ))}
        </div>
        <Paragraph>
          Momentum Score is built from Acceleration at 40%, Cultural Gravity at 35%, and Longevity at 25%. Leaderboard ranking uses Motion Score = Momentum Score x A&R Alpha, where A&R Alpha is a per-pick competitive modifier rewarding early, low-ownership conviction. The Daily winner is determined by the best Alpha-adjusted single flex pick for that day. Cycle and Season winners are determined by cumulative Motion over the relevant competition period.
        </Paragraph>
        <Paragraph>
          In the event of a tie, the tiebreaker is: (1) higher A&R Alpha; (2) higher Acceleration component; (3) if still tied, the earlier roster lock timestamp for that competition period.
        </Paragraph>

        {/* 6. Prize Claim Procedure */}
        <SectionTitle>6. Prize Claim Procedure</SectionTitle>
        <Rule num={1}>
          Winners are notified via in-app notification and email to their registered address within 24 hours of the applicable competition period closing and scores being finalized.
        </Rule>
        <Rule num={2}>
          Winners must submit a prize claim within 14 days of notification. Failure to claim within 14 days may result in forfeiture of the prize. Sponsor reserves the right to award forfeited prizes to the next highest-ranked eligible participant.
        </Rule>
        <Rule num={3}>
          To claim a prize, winners must complete the in-app claim form, which includes: (a) acceptance of these Official Rules; (b) confirmation of eligibility (age 18+); (c) selection of payment method; (d) provision of legal name and mailing address; and (e) for prizes of $600 or more, provision of taxpayer identification information.
        </Rule>
        <Rule num={4}>
          Sponsor will use commercially reasonable efforts to disburse prize payments within 24 hours of claim verification. Actual timing depends on payment method selected and verification requirements. Wire transfers and check payments may take longer.
        </Rule>
        <Rule num={5}>
          Season title recipients may be required to complete an IRS Form W-9 before payment will be issued. Sponsor will contact winners at their registered email with instructions. Payment is contingent on receipt of required tax documentation.
        </Rule>

        {/* 7. Payment Methods */}
        <SectionTitle>7. Accepted Payment Methods</SectionTitle>
        <Paragraph>
          Prizes may be disbursed via the following methods, subject to availability and participant eligibility:
        </Paragraph>
        <div style={{ marginBottom: 24 }}>
          {[
            { method: 'Venmo', detail: 'Available for all prize tiers. Requires valid @handle.' },
            { method: 'Cash App', detail: 'Available for all prize tiers. Requires valid $cashtag.' },
            { method: 'Zelle', detail: 'Available for all prize tiers. Requires phone number or email linked to a Zelle account.' },
            { method: 'Check by Mail', detail: 'Available for larger prize tiers. Allow 7-10 business days for delivery.' },
            { method: 'Wire Transfer', detail: 'Available for larger prize tiers. Wire instructions provided after W-9 completion. Allow 3-5 business days.' },
          ].map(p => (
            <div key={p.method} style={{
              borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '14px 0',
              display: 'flex', gap: 16,
              fontFamily: "'Cabinet Grotesk', sans-serif",
            }}>
              <span style={{ color: '#00E5FF', fontWeight: 700, fontSize: 14, minWidth: 120 }}>{p.method}</span>
              <span style={{ color: '#888', fontSize: 14 }}>{p.detail}</span>
            </div>
          ))}
        </div>
        <Paragraph>
          Sponsor reserves the right to add or remove payment methods at any time. If a winner's chosen method is unavailable, Sponsor will contact the winner to arrange an alternative.
        </Paragraph>

        {/* 8. Taxes */}
        <SectionTitle>8. Taxes and Reporting</SectionTitle>
        <Paragraph>
          All prizes are awarded as-is. Sponsor is not responsible for any taxes, fees, or other charges associated with receiving a prize. Winners are solely responsible for all applicable federal, state, and local taxes. Sponsor will issue an IRS Form 1099-MISC for prizes with a fair market value of $600 or more in a calendar year, as required by law. Sponsor may require a winner to submit a completed IRS Form W-9 as a condition of prize payment.
        </Paragraph>

        {/* 9. General Conditions */}
        <SectionTitle>9. General Conditions</SectionTitle>
        <Paragraph>
          Sponsor reserves the right to modify, suspend, or cancel this Competition at any time if, in its sole discretion, the Competition cannot be conducted as planned due to tampering, technical failures, fraud, or other causes beyond Sponsor's control. Any attempt to undermine the legitimate operation of the Competition in violation of these Official Rules may be grounds for disqualification.
        </Paragraph>
        <Paragraph>
          Sponsor is not responsible for: (1) failed, lost, late, incomplete, or misdirected entries; (2) lost, interrupted or unavailable network, server, or other connections; (3) computer or software malfunctions; (4) unauthorized human intervention; or (5) any other error of any kind whether human, mechanical or electronic.
        </Paragraph>
        <Paragraph>
          By entering, participants agree to release and hold harmless Sponsor, its affiliates, subsidiaries, officers, directors, employees, and agents from any liability, injury, loss, or damage of any kind arising from or in connection with participation in this Competition or acceptance or use of a prize.
        </Paragraph>

        {/* 10. Disputes */}
        <SectionTitle>10. Disputes</SectionTitle>
        <Paragraph>
          All issues and questions concerning the construction, validity, interpretation, and enforceability of these Official Rules shall be governed by, and construed in accordance with, the laws of the State of Delaware, without giving effect to any conflict of law or choice of law rules. As a condition of participating, each participant agrees that any and all disputes and causes of action arising out of or connected with this Competition, shall be resolved individually, without resort to any form of class action.
        </Paragraph>

        {/* FAQ */}
        <SectionTitle>Frequently Asked Questions</SectionTitle>
        <div>
          <FAQItem q="What makes LabelHead skill-based?">
            Winners are determined by knowledge, strategy, and demonstrated expertise in evaluating music industry momentum. Prize pools are funded in advance by Sponsor and its commercial partners, not by participant entry fees.
          </FAQItem>
          <FAQItem q="Do I have to pay to enter?">
            No. There is no purchase or payment of any kind required to enter or compete. LabelHead is free to play. Prize pools are not funded by entry fees.
          </FAQItem>
          <FAQItem q="Why do you collect my legal name and address?">
            This information is required for prize disbursement and, where applicable, tax reporting. For prizes of $600 or more, we are legally required to issue an IRS Form 1099-MISC and may need your taxpayer identification information.
          </FAQItem>
          <FAQItem q="How quickly will I receive my prize?">
            We aim to send payment within 24 hours of claim verification for Venmo, Cash App, and Zelle. Check and wire transfer payments may take longer. Season prize payments require W-9 completion first.
          </FAQItem>
          <FAQItem q="What if I don't claim within 14 days?">
            Unclaimed prizes may be forfeited after 14 days of notification. Sponsor may award forfeited prizes to the next highest-ranked eligible participant. Contact support@labelhead.gg if you believe you have an unclaimed prize.
          </FAQItem>
          <FAQItem q="Can I win multiple prizes in the same season?">
            Yes. A participant may win The Daily, a Cycle, and the Season title independently. These are separate competition periods with separate prize pools. Winning one does not affect eligibility for another.
          </FAQItem>
          <FAQItem q="What states have restrictions?">
            Residents of Arizona, Arkansas, Connecticut, Delaware, Florida, Louisiana, Maryland, Montana, South Carolina, South Dakota, Tennessee may have additional restrictions. If you are in one of these states, consult applicable law. Sponsor recommends all participants check their state's regulations regarding skill-based competitions before entering.
          </FAQItem>
        </div>

        {/* Footer */}
        <div style={{
          marginTop: 60, paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.06)',
          fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 12, color: '#555',
          lineHeight: 1.7,
        }}>
          <p>Questions? Contact <a href="mailto:support@labelhead.gg" style={{ color: '#00E5FF' }}>support@labelhead.gg</a></p>
          <p style={{ marginTop: 8 }}>
            These Official Rules are the complete and final rules for the LabelHead Founding Season competition. These rules supersede any prior or concurrent representations.
          </p>
          <div style={{ marginTop: 24, display: 'flex', gap: 20 }}>
            <Link to="/methodology" style={{ color: '#555', textDecoration: 'none' }}>Methodology</Link>
            <Link to="/integrity" style={{ color: '#555', textDecoration: 'none' }}>Integrity Policy</Link>
            <Link to="/home" style={{ color: '#555', textDecoration: 'none' }}>Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

