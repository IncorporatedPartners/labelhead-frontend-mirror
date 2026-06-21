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

const formula: React.CSSProperties = {
  border: '1px solid rgba(242,240,235,0.14)',
  borderRadius: 8,
  background: 'rgba(242,240,235,0.035)',
  padding: '18px 20px',
  color: '#F2F0EB',
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 18,
  fontWeight: 800,
  lineHeight: 1.45,
  margin: '22px 0 28px',
};

const componentGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
  gap: 12,
  margin: '22px 0 30px',
};

const componentCard: React.CSSProperties = {
  border: '1px solid rgba(242,240,235,0.1)',
  borderRadius: 8,
  background: 'rgba(242,240,235,0.03)',
  padding: 18,
};

const linksRow: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 14,
  marginTop: 30,
  paddingTop: 24,
  borderTop: '1px solid rgba(242,240,235,0.08)',
};

export const MethodologyPage: React.FC = () => {
  return (
    <div style={{ background: '#0A0A0A', minHeight: '100vh' }}>
      <main style={pageWrap}>
        <div style={overline}>Methodology</div>
        <h1 style={h1}>How the Momentum Score Works and What We Do Not Touch</h1>
        <p style={meta}>Version 1.0 · Effective June 15, 2026 · Owner: LabelHead</p>

        <p style={paragraph}>This page explains the scoring sequence in plain English. It is methodology transparency copy, not legal advice.</p>
        <div style={formula}>Momentum Score x A&R Alpha = Motion Score</div>

        <h2 style={sectionTitle}>The Conversion Sequence</h2>
        <p style={paragraph}>Momentum Score is the artist metric.</p>
        <p style={paragraph}>A&R Alpha is the pick-level competition modifier.</p>
        <p style={paragraph}>Motion Score is the competition result.</p>
        <p style={paragraph}>Momentum Score is rendered on a 0-15 display scale. Raw Momentum components are scored on a 0-100 component scale before weighting.</p>
        <p style={paragraph}>A&R Alpha has a canonical range of 0.7 to 1.5. A missing legacy Alpha ledger row falls back to 1.0.</p>

        <h2 style={sectionTitle}>The Three Momentum Components</h2>
        <div style={componentGrid}>
          {[
            ['Acceleration', '40%', 'Audience-activity growth velocity.'],
            ['Cultural Gravity', '35%', 'Weighted mention velocity and cultural pull from tiered media sources.'],
            ['Longevity', '25%', 'Sustained above-baseline heat across consecutive Cycles.'],
          ].map(([name, weight, desc]) => (
            <div key={name} style={componentCard}>
              <div style={{ color: '#F2F0EB', fontSize: 15, fontWeight: 800, marginBottom: 8, fontFamily: "'Cabinet Grotesk', sans-serif" }}>{name}</div>
              <div style={{ color: '#00E5FF', fontSize: 24, fontWeight: 900, marginBottom: 10, fontFamily: "'Cabinet Grotesk', sans-serif", fontVariantNumeric: 'tabular-nums' }}>{weight}</div>
              <div style={{ color: '#8F8980', fontSize: 14, lineHeight: 1.55, fontFamily: "'Cabinet Grotesk', sans-serif" }}>{desc}</div>
            </div>
          ))}
        </div>
        <p style={paragraph}>There are no additive bonuses in the current Momentum composite.</p>

        <h2 style={sectionTitle}>Data Sources and Roles</h2>
        <p style={paragraph}>Spotify is the consumption core.</p>
        <p style={paragraph}>Songstats is the Tier-1 Acceleration velocity input in current architecture canon.</p>
        <p style={paragraph}>Soundcharts is social-signal input only.</p>
        <p style={paragraph}>Chartmetric is raw-input-only when licensed and must not be surfaced as a pass-through score.</p>
        <p style={paragraph}>TikTok signal influence has a hard cap of 0.20.</p>
        <p style={paragraph}>Additional documented sources include Last.fm, YouTube Data API v3, Shazam via RapidAPI, Genius, Ticketmaster, Wikipedia, and the tiered media source registry.</p>

        <h2 style={sectionTitle}>Caps and Anti-Spike Design</h2>
        <p style={paragraph}>Momentum uses three weighted components rather than one single input.</p>
        <p style={paragraph}>Cultural Gravity has documented caps, including a magnitude-only cap of 85 and a per-artist rollup cap.</p>
        <p style={paragraph}>One logical narrative event contributes once to Cultural Gravity.</p>
        <p style={paragraph}>Partner media is excluded from Cultural Gravity for artists rostered by the partner's competitor account.</p>

        <h2 id="what-we-do-not-touch" style={sectionTitle}>What We Do Not Touch</h2>
        <p style={paragraph}>LabelHead does not use ownership saturation as a Momentum input.</p>
        <p style={paragraph}>LabelHead does not use paid products as score inputs.</p>
        <p style={paragraph}>LabelHead does not let staff analysis, scout reports, Backchannel posts, or human interpretation write to Momentum.</p>
        <p style={paragraph}>LabelHead does not use beef event records as score inputs.</p>
        <p style={paragraph}>LabelHead does not modify Momentum through A&R Alpha or Motion.</p>
        <p style={paragraph}>LabelHead does not reconstruct pick-time Alpha from later ownership saturation for live captured picks.</p>

        <h2 style={sectionTitle}>Pick Capture and Early-Adopter Protection</h2>
        <p style={paragraph}>A&R Alpha is captured at pick time.</p>
        <p style={paragraph}>Captured Alpha uses ownership saturation at the time of the pick.</p>
        <p style={paragraph}>Later ownership increases do not reduce the original picker's captured Alpha.</p>
        <p style={paragraph}>The initial opening field settles as a batch, and submission order does not create an Alpha advantage.</p>

        <h2 style={sectionTitle}>The Daily and Cycles</h2>
        <p style={paragraph}>The competitive unit is a Cycle.</p>
        <p style={paragraph}>The 24-hour format is called The Daily.</p>
        <p style={paragraph}>Cycle totals rank roster performance through the Cycle.</p>
        <p style={paragraph}>Prize-pool figures should not be published until sponsor confirmation is complete.</p>

        <div style={linksRow}>
          <Link to="/integrity" className="text-[13px] font-[700] uppercase tracking-[0.1em] text-brand-accent hover:opacity-75">
            Integrity Policy
          </Link>
          <Link to="/rules" className="text-[13px] font-[700] uppercase tracking-[0.1em] text-text-metadata hover:text-brand-accent">
            Official Rules
          </Link>
        </div>
      </main>
    </div>
  );
};
