import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTourContext } from '../context/TourContext';
import { formatTimeUntilLock } from '../lib/constants';
import {
  Search,
  UserPlus,
  Lock,
  BarChart3,
  Zap,
  Sparkles,
  Flame,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Newspaper,
} from 'lucide-react';

const overlineStyle: React.CSSProperties = {
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: '#00E5FF',
  marginBottom: 12,
};

const headlineStyle: React.CSSProperties = {
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 32,
  fontWeight: 800,
  color: '#F2F0EB',
  marginBottom: 20,
  lineHeight: 1.15,
};

const bodyStyle: React.CSSProperties = {
  fontFamily: "'Cabinet Grotesk', sans-serif",
  fontSize: 16,
  color: '#888',
  lineHeight: 1.7,
  marginBottom: 24,
};

const cardStyle: React.CSSProperties = {
  background: '#111',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: 12,
  padding: 24,
  marginBottom: 12,
};

const Section: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section style={{ marginBottom: 80 }}>{children}</section>
);

const FAQItem: React.FC<{ q: string; a: string }> = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      style={{
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '20px 0',
        cursor: 'pointer',
      }}
      onClick={() => setOpen(!open)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 15,
          fontWeight: 600,
          color: '#F2F0EB',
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
          fontSize: 14,
          color: '#888',
          lineHeight: 1.7,
          marginTop: 12,
          paddingRight: 32,
        }}>
          {a}
        </div>
      )}
    </div>
  );
};

export const HowToPlayPage: React.FC = () => {
  const { user } = useAuth();
  const { startTour } = useTourContext();

  return (
    <div style={{ background: '#0A0A0A', minHeight: '100vh' }}>
      {/* Sticky top nav */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(10,10,10,0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <Link
          to={user ? '/home' : '/login'}
          style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: '#888',
            textDecoration: 'none',
            textTransform: 'uppercase',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <ArrowLeft size={14} /> Back
        </Link>
        <Link to="/" className="flex items-center">
          <img
            src="/brand/labelhead-logo-lockup-cropped.png"
            alt="LabelHead"
            className="hidden md:block"
            style={{ height: 20, mixBlendMode: 'screen' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <img
            src="/brand/labelhead-icon.svg"
            alt="LabelHead"
            className="block md:hidden"
            style={{ height: 28 }}
          />
        </Link>
        <button
          onClick={startTour}
          style={{
            background: 'none',
            border: '1px solid rgba(0,229,255,0.3)',
            borderRadius: 8,
            padding: '6px 14px',
            color: '#00E5FF',
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'border-color 150ms, background 150ms',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,229,255,0.08)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
        >
          Take the Tour
        </button>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-[680px] px-4 pt-10 pb-[120px] md:px-6 md:pt-[60px]">

        {/* Section 1 — The Competition */}
        <Section>
          <div style={overlineStyle}>HOW TO PLAY</div>
          <h1 style={{ ...headlineStyle, fontSize: 40 }}>Fantasy Sports for Hip-Hop Culture.</h1>
          <p style={bodyStyle}>
            LabelHead is a cycle-based competition. Sign 5 real artists to your roster and earn points based on how much they outperform what the market expects — not how popular they already are.
          </p>
          <p style={bodyStyle}>
            The streets already know who's next. Now there's something that pays you for it.
          </p>
          <p style={bodyStyle}>
            Rosters lock every Monday. Scores come from real streaming data. The standings are public and permanent.
          </p>
        </Section>

        {/* Section 2 — The Weekly Cycle */}
        <Section>
          <div style={overlineStyle}>THE CYCLE</div>
          <h2 style={headlineStyle}>Every cycle is a fresh competition.</h2>

          <div className="grid grid-cols-2 gap-3 mb-8 md:grid-cols-4">
            {[
              { label: 'Scout', desc: 'Browse the Artists page', Icon: Search },
              { label: 'Sign', desc: 'Sign up to 5 artists', Icon: UserPlus },
              { label: 'Lock', desc: 'Monday midnight UTC', Icon: Lock },
              { label: 'Score', desc: 'Points from real data', Icon: BarChart3 },
            ].map((s, i) => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{
                  ...cardStyle,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '20px 12px',
                  marginBottom: 0,
                }}>
                  <div style={{ marginBottom: 10, color: '#00E5FF' }}>
                    <s.Icon size={22} strokeWidth={1.8} />
                  </div>
                  <div style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: '#F2F0EB',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                  }}>
                    {s.label}
                  </div>
                  <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11, color: '#666', lineHeight: 1.4 }}>
                    {s.desc}
                  </div>
                </div>
                {i < 3 && (
                  <div style={{ color: '#333', marginTop: 8, display: 'flex', justifyContent: 'center' }}>
                    <ArrowRight size={16} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={bodyStyle}>
            <strong style={{ color: '#F2F0EB' }}>Scout</strong> — Browse the Artists page. Momentum scores, tier rankings, and Staff briefings show you who's moving.
          </div>
          <div style={bodyStyle}>
            <strong style={{ color: '#F2F0EB' }}>Sign</strong> — Sign up to 5 artists to your roster. Change them any time before the lock.
          </div>
          <div style={bodyStyle}>
            <strong style={{ color: '#F2F0EB' }}>Lock</strong> — Rosters freeze every Monday at midnight UTC. No changes after.
          </div>
          <div style={bodyStyle}>
            <strong style={{ color: '#F2F0EB' }}>Score</strong> — Points drop from real streaming data. Results post to the standings.
          </div>
        </Section>

        {/* Section 3 — Momentum */}
        <Section>
          <div style={overlineStyle}>MOMENTUM</div>
          <h2 style={headlineStyle}>The number that matters.</h2>
          <p style={bodyStyle}>
            Every artist on LabelHead has a <strong style={{ color: '#00E5FF' }}>Momentum score</strong>. It's the single number you'll see on every card, every ranking, every profile. It tells you how fast an artist is moving — right now.
          </p>
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: '#00E5FF', fontFamily: "'Cabinet Grotesk', sans-serif" }}>+14.2</span>
              <span style={{ fontSize: 14, color: '#888', fontFamily: "'Cabinet Grotesk', sans-serif" }}>← This is Momentum</span>
            </div>
            <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14, color: '#666', lineHeight: 1.7 }}>
              Momentum is the artist's real cultural momentum, built from three factors: <span style={{ color: '#00E5FF' }}>Acceleration</span> (how fast they're growing), <span style={{ color: '#F59E0B' }}>Cultural Gravity</span> (the narrative weight pulling toward them), and <span style={{ color: '#8B5CF6' }}>Longevity</span> (how consistently they hold heat). A high positive number means an artist is on a serious run. Negative means they're cooling off.
            </div>
          </div>
          <p style={bodyStyle}>
            You don't need to understand the math. Just know: <strong style={{ color: '#F2F0EB' }}>higher Momentum = more points for your roster</strong>. The rest is about knowing which artists are about to move before everyone else catches on.
          </p>
        </Section>

        {/* Section 4 — Scoring */}
        <Section>
          <div style={overlineStyle}>SCORING</div>
          <h2 style={headlineStyle}>The culture rewards the ones who knew first.</h2>
          <p style={bodyStyle}>
            Your points are not based on picking famous artists. They're based on picking artists who blow up after you sign them — when nobody else saw it coming.
          </p>

          {[
            {
              Icon: Zap, name: 'Acceleration', pct: '40%', color: '#00E5FF',
              tagline: 'Rate of audience growth vs. prior 4-cycle baseline',
              detail: 'An artist going from 1M to 3M monthly listeners scores higher than one going from 50M to 52M. The jump matters more than the number.',
            },
            {
              Icon: Sparkles, name: 'Cultural Gravity', pct: '35%', color: '#F59E0B',
              tagline: 'Narrative weight — sustained cultural pull across coverage',
              detail: 'How hard the culture is pulling toward this artist — press, conversation, and narrative momentum that external data confirms. This is competition-agnostic: it measures the artist, not who owns them.',
            },
            {
              Icon: Flame, name: 'Longevity', pct: '25%', color: '#8B5CF6',
              tagline: 'Sustained heat across consecutive cycles',
              detail: "Artists who stay hot cycle after cycle keep stacking your points. One-cycle flashes don't sustain Longevity scores.",
            },
          ].map((c) => (
            <div key={c.name} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <c.Icon size={18} strokeWidth={1.8} color={c.color} />
                  <span style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: c.color,
                    textTransform: 'uppercase',
                  }}>
                    {c.name}
                  </span>
                </div>
                <span style={{
                  fontFamily: "'Cabinet Grotesk', sans-serif",
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#F2F0EB',
                }}>
                  {c.pct}
                </span>
              </div>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 14,
                fontWeight: 600,
                color: '#aaa',
                marginBottom: 10,
                fontStyle: 'italic',
              }}>
                "{c.tagline}"
              </div>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 14,
                color: '#666',
                lineHeight: 1.6,
              }}>
                {c.detail}
              </div>
            </div>
          ))}
        </Section>

        {/* Section 5 — Narrative Intelligence */}
        <Section>
          <div style={overlineStyle}>NARRATIVE INTELLIGENCE</div>
          <h2 style={headlineStyle}>We read the press so you don't have to.</h2>
          <p style={bodyStyle}>
            LabelHead tracks real editorial coverage from credible music publications — not social media noise, not aggregated links. Structured events detected from the sources that matter.
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2" style={{ marginBottom: 24 }}>
            {[
              { type: 'MAJOR INTERVIEW', source: 'Pitchfork', label: 'Kendrick Lamar sits down for a rare 40-minute feature', color: '#00E5FF' },
              { type: 'ALBUM ROLLOUT', source: 'XXL', label: 'Single dropped, tracklist confirmed, features leaked', color: '#F59E0B' },
              { type: 'CO-SIGN', source: 'Rolling Stone', label: 'Drake brings out rising artist at OVO Fest', color: '#00C48C' },
              { type: 'CONTROVERSY', source: 'The Shade Room', label: 'Beef escalation — public response pending', color: '#FF4D4D' },
            ].map((e) => (
              <div key={e.type} style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <Newspaper size={14} strokeWidth={1.8} color={e.color} />
                  <span style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: '0.08em',
                    color: e.color, textTransform: 'uppercase',
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                  }}>
                    {e.type}
                  </span>
                </div>
                <div style={{
                  fontFamily: "'Cabinet Grotesk', sans-serif",
                  fontSize: 13, color: '#aaa', lineHeight: 1.5, marginBottom: 8,
                }}>
                  {e.label}
                </div>
                <div style={{
                  fontSize: 10, color: '#555', letterSpacing: '0.06em',
                  fontFamily: "'Cabinet Grotesk', sans-serif",
                }}>
                  Source: {e.source}
                </div>
              </div>
            ))}
          </div>

          <p style={bodyStyle}>
            Narrative events appear on artist dossier pages with source attribution and confidence levels. Scout Reports synthesize this coverage with scoring data — so you see whether momentum is being confirmed by the press, led by it, or running ahead without follow-through.
          </p>
          <p style={{ ...bodyStyle, color: '#555', fontSize: 14 }}>
            Real publications. Real events. Real signal.
          </p>
        </Section>

        {/* Section 6 — The Artist Pool */}
        <Section>
          <div style={overlineStyle}>THE ARTIST POOL</div>
          <h2 style={headlineStyle}>Not every artist. The right ones.</h2>
          <p style={bodyStyle}>
            LabelHead tracks artists across Hip-Hop, Afrobeats, Latin, UK Drill/Rap, and R&B. Every artist has a tier.
          </p>

          <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#111' }}>
                  <th style={{ padding: '14px 16px', textAlign: 'left', fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11, letterSpacing: '0.08em', color: '#555', fontWeight: 700, textTransform: 'uppercase' }}>Tier</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left', fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11, letterSpacing: '0.08em', color: '#555', fontWeight: 700, textTransform: 'uppercase' }}>What It Means</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { tier: 'MAJOR', color: '#00E5FF', desc: 'High baseline. Hard to move the market with. Safe but low ceiling.' },
                  { tier: 'RISING', color: '#00C48C', desc: 'Building real momentum. Good signal, real upside.' },
                  { tier: 'INFLECTION', color: '#FFA800', desc: 'At a turning point right now. Highest A&R Alpha potential.' },
                  { tier: 'SLEEPER', color: '#A78BFA', desc: 'Low profile, low ownership. If they move, you eat.' },
                  { tier: 'WATCH', color: '#888', desc: 'On the radar. Not yet scorable.' },
                ].map((t) => (
                  <tr key={t.tier} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        fontFamily: "'Cabinet Grotesk', sans-serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: t.color,
                        padding: '3px 8px',
                        border: `1px solid ${t.color}33`,
                        borderRadius: 4,
                        background: `${t.color}11`,
                      }}>
                        {t.tier}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#888', lineHeight: 1.5 }}>{t.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* Section 6 — The Staff */}
        <Section>
          <div style={overlineStyle}>YOUR STAFF</div>
          <h2 style={headlineStyle}>Intel that doesn't sleep.</h2>
          <p style={bodyStyle}>
            Cycle briefings built from real streaming signals, release window data, and market positioning. Not generic recommendations — reads.
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              { name: 'Jordan Ellis', role: 'A&R Intelligence', desc: 'Breakout signals, release windows, early reads.' },
              { name: 'Marcus Webb', role: 'Analytics', desc: 'Cycle momentum rankings, data-driven market positioning.' },
            ].map((s) => (
              <div key={s.name} style={cardStyle}>
                <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 16, fontWeight: 700, color: '#F2F0EB', marginBottom: 4 }}>
                  {s.name}
                </div>
                <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#00E5FF', marginBottom: 12, textTransform: 'uppercase' }}>
                  {s.role}
                </div>
                <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13, color: '#666', lineHeight: 1.5 }}>
                  {s.desc}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Section 7 — Winning */}
        <Section>
          <div style={overlineStyle}>THE STANDINGS</div>
          <h2 style={headlineStyle}>Your imprint is your record.</h2>
          <p style={bodyStyle}>
            You compete under your label name. The standings are public. Your pick history is visible and permanent.
          </p>
          <p style={bodyStyle}>
            The ones who knew early — everyone sees it. The ones who didn't — everyone sees that too.
          </p>
        </Section>

        {/* Section 8 — FAQ */}
        <Section>
          <div style={overlineStyle}>FAQ</div>
          <h2 style={headlineStyle}>Common questions.</h2>
          <div>
            <FAQItem q="What is Momentum?" a="Momentum is the primary score you see on every artist card — the artist's real cultural momentum. It's a composite of three factors: Acceleration (rate of growth), Cultural Gravity (narrative weight), and Longevity (sustained heat). A high Momentum score means an artist is on a strong upward run. Momentum measures the artist. Motion measures the label." />
            <FAQItem q="How often do rosters lock?" a="Every Monday at midnight UTC. This is synchronized globally — no timezone gives an advantage." />
            <FAQItem q="How many artists can I sign?" a="Exactly 5. Your roster has 5 slots. You can change your picks any time before the cycle lock." />
            <FAQItem q="Can I change my roster mid-cycle?" a="Yes — as many times as you want before the lock. After Monday midnight UTC, your roster is frozen for the cycle." />
            <FAQItem q="What if an artist I signed isn't in the pool?" a="All artists in your roster are drawn from the official artist pool. If an artist is removed from the pool, your pick carries over until you replace them." />
            <FAQItem q="How is ownership calculated?" a="Ownership = the percentage of active competing rosters that include that artist. Low ownership at the moment you pick earns a stronger A&R Alpha — the multiplier that turns Momentum into your leaderboard Motion." />
            <FAQItem q="What's a Founding Season member?" a="You. The first cohort of competitors to earn a spot are Founding members. This tier is permanent — it's a badge that will always show on your leaderboard profile." />
            <FAQItem q="Is this gambling?" a="No. LabelHead is a skill-based competition with fixed, sponsor-funded prizes. It operates on demonstrated music industry knowledge, not chance." />
            <FAQItem q="What is Narrative Intelligence?" a="LabelHead tracks real editorial coverage from publications like Pitchfork, Rolling Stone, XXL, and The Shade Room. When an artist has a major interview, album announcement, controversy, or co-sign, it shows up on their profile as a narrative event. Scout Reports synthesize this coverage with scoring data to give you a more complete read." />
            <FAQItem q="Does press coverage affect my score?" a="Yes — real editorial coverage feeds Cultural Gravity, one of the three Momentum components. Narrative context also helps you make better signing decisions by showing whether momentum is being confirmed, led, or contradicted by real cultural coverage." />
          </div>
        </Section>

        {/* Section 9 — CTA */}
        <section style={{ textAlign: 'center', padding: '40px 0' }}>
          <h2 style={{ ...headlineStyle, marginBottom: 12 }}>Ready to compete?</h2>
          <p style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 15,
            color: '#888',
            marginBottom: 32,
          }}>
            {user ? `Your roster is open. The lock is in ${formatTimeUntilLock()}.` : 'Your roster is open.'}
          </p>
          <Link
            to={user ? '/artists' : '/login'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: '#00E5FF',
              color: '#0A0A0A',
              padding: '14px 40px',
              borderRadius: 10,
              fontFamily: "'Cabinet Grotesk', sans-serif",
              fontSize: 14,
              fontWeight: 700,
              textDecoration: 'none',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              transition: 'opacity 0.15s',
            }}
          >
            {user ? 'OPEN YOUR ROSTER' : 'REQUEST ACCESS'} <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </div>
  );
};
