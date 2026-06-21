import React from 'react';
import { Link } from 'react-router-dom';

const pageWrap: React.CSSProperties = {
  maxWidth: 920,
  margin: '0 auto',
  padding: '56px 24px 120px',
};

const overline: React.CSSProperties = {
  color: '#00E5FF',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  marginBottom: 18,
};

const h1: React.CSSProperties = {
  color: '#F2F0EB',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 44,
  fontWeight: 900,
  lineHeight: 1.05,
  margin: '0 0 14px',
};

const meta: React.CSSProperties = {
  color: '#6F6B63',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 13,
  lineHeight: 1.6,
  fontVariantNumeric: 'tabular-nums',
  marginBottom: 34,
};

const sectionTitle: React.CSSProperties = {
  color: '#F2F0EB',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 20,
  fontWeight: 800,
  lineHeight: 1.2,
  margin: '42px 0 14px',
};

const paragraph: React.CSSProperties = {
  color: '#A5A099',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 15,
  lineHeight: 1.75,
  margin: '0 0 14px',
};

const notice: React.CSSProperties = {
  border: '1px solid rgba(242,240,235,0.14)',
  borderRadius: 8,
  background: 'rgba(242,240,235,0.035)',
  padding: '18px 20px',
  marginBottom: 28,
};

const linksRow: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 14,
  marginTop: 30,
  paddingTop: 24,
  borderTop: '1px solid rgba(242,240,235,0.08)',
};

export const IntegrityPolicyPage: React.FC = () => {
  return (
    <div style={{ background: '#0A0A0A', minHeight: '100vh' }}>
      <main style={pageWrap}>
        <div style={overline}>Competition Integrity</div>
        <h1 style={h1}>Competition Integrity & Neutrality Policy</h1>
        <p style={meta}>Version 1.0 · Effective June 15, 2026 · Owner: LabelHead</p>

        <div style={notice}>
          <p style={{ ...paragraph, color: '#F2F0EB', fontWeight: 700, marginBottom: 8 }}>
            What this establishes
          </p>
          <p style={{ ...paragraph, marginBottom: 0 }}>
            LabelHead's public neutrality standard: Momentum is an artist metric derived from third-party sources, and LabelHead-controlled parties do not get a scoring lever. This page is trust copy, not legal advice.
          </p>
        </div>

        <h2 style={sectionTitle}>The Neutrality Principle</h2>
        <p style={paragraph}>Momentum Score is defined as an artist metric, not a competition mechanic.</p>
        <p style={paragraph}>Momentum Score uses three components: Acceleration, Cultural Gravity, and Longevity.</p>
        <p style={paragraph}>Momentum Score derives from third-party data sources and not from human editorial overrides.</p>
        <p style={paragraph}>Ownership saturation does not influence Momentum Score.</p>
        <p style={paragraph}>Momentum measures the artist. Motion measures the label.</p>

        <h2 id="partner-integrity-rule" style={sectionTitle}>The Partner Integrity Rule</h2>
        <p style={paragraph}>Partner media sources are excluded from Cultural Gravity computation for artists rostered by the partner's competitor account.</p>
        <p style={paragraph}>The rule exists so a partner, sponsor, host, or affiliated media source cannot move its own rostered artist's score through its own coverage.</p>
        <p style={paragraph}>Partner-source exclusions are a neutrality feature, not a sponsorship benefit.</p>

        <h2 style={sectionTitle}>Prize-Pool Integrity</h2>
        <p style={paragraph}>Prize pools are designed to be funded in advance, fixed before the relevant competition window, and winnable without paying for a product.</p>
        <p style={paragraph}>The competition is structured around cultural foresight: competitors build rosters, hold artists through Cycles, and are ranked by Motion generated from third-party artist performance data and captured pick-time conditions.</p>
        <p style={paragraph}>LabelHead does not publish prize-pool figures until sponsor confirmation is complete.</p>

        <h2 style={sectionTitle}>Manipulation Resistance</h2>
        <p style={paragraph}>Momentum Score uses three independent components: Acceleration at 40%, Cultural Gravity at 35%, and Longevity at 25%.</p>
        <p style={paragraph}>No single spike is designed to carry the full Momentum Score because the components are weighted and separated.</p>
        <p style={paragraph}>TikTok signal influence is capped at 0.20.</p>
        <p style={paragraph}>Cultural Gravity has documented caps, including a magnitude cap of 85 and a per-artist rollup cap.</p>
        <p style={paragraph}>One logical narrative event contributes once to Cultural Gravity.</p>
        <p style={paragraph}>Beef-related events are display-layer objects only and do not feed score computation.</p>

        <h2 style={sectionTitle}>Momentum vs Motion</h2>
        <p style={paragraph}>A&R Alpha converts Momentum Score into Motion Score.</p>
        <p style={paragraph}>A&R Alpha is a competition-layer modifier for a specific pick.</p>
        <p style={paragraph}>A&R Alpha is captured at pick time and is designed not to be recomputed from current ownership saturation.</p>
        <p style={paragraph}>Motion Score is leaderboard currency and is not the primary B2B artist metric.</p>
        <p style={paragraph}>Motion does not modify Momentum or change the artist's underlying score.</p>

        <h2 style={sectionTitle}>Verification Commitments</h2>
        <p style={paragraph}>LabelHead intends to use independent accounting verification for funded prize pools once a qualified provider is contracted.</p>
        <p style={paragraph}>LabelHead intends to document Selection Sunday verification once provider, scope, and evidence standard are approved.</p>
        <p style={paragraph}>No third-party verifier, counsel, advisor, sponsor, or partner is represented as engaged by this policy unless separately announced after signed confirmation.</p>

        <h2 style={sectionTitle}>Change Management</h2>
        <p style={paragraph}>This policy is versioned and dated.</p>
        <p style={paragraph}>Material changes should be recorded in a public change log.</p>
        <p style={paragraph}>The record should show what changed, when it changed, and which prior version it replaced.</p>

        <div style={linksRow}>
          <Link to="/methodology" className="text-[13px] font-[700] uppercase tracking-[0.1em] text-brand-accent hover:opacity-75">
            Methodology
          </Link>
          <Link to="/rules" className="text-[13px] font-[700] uppercase tracking-[0.1em] text-text-metadata hover:text-brand-accent">
            Official Rules
          </Link>
        </div>
      </main>
    </div>
  );
};
