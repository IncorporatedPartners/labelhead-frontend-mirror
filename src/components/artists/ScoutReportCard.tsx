import { useState, useEffect, useCallback } from 'react';
import { FileSearch } from 'lucide-react';
import { fetchApiResponse } from '../../lib/api';
import { STAFF_DISCLOSURE, STAFF_DISCLOSURE_EXPANDED, SPECIALISTS } from '../../data/staffPass';
import InfoTooltip from '../ui/InfoTooltip';
import { SpecialistFace } from '../staff/SpecialistFace';

const JORDAN = SPECIALISTS.find((s) => s.id === 'ar')!;

interface ScoutReportData {
  headline: string;
  summary: string;
  bullCase: string;
  riskCase: string;
  rosterFit: string | null;
  action: 'sign' | 'watchlist' | 'pass' | 'monitor';
  confidence: 'low' | 'medium' | 'high';
  signalTags: string[];
  generatedAt: string;
  promptVersion: string;
  model: string;
  sourceSnapshotAt: string;
}

interface ScoutReportResponse {
  report: ScoutReportData;
  latencyMs: number;
  fromCache: boolean;
}

interface ScoutReportCardProps {
  artistId?: string;
  artistName: string;
  userId?: string;
}

// Color constants matching the existing design system
const C = {
  bg: '#141414',
  app: '#0D0D0D',
  elev: '#1A1A1A',
  border: '#222222',
  subtle: '#1A1A1A',
  surface: '#111111',
  surface2: '#1E1E1E',
  tp: '#F0F0F0',
  ts: '#888888',
  tm: '#444444',
  cyan: '#00E5FF',
  amber: '#FFA800',
  green: '#00C48C',
  red: '#FF4D4D',
  purple: '#A78BFA',
  dim: '#666666',
  muted: '#AAAAAA',
  accent: '#00E5FF',
  positive: '#00C48C',
  negative: '#FF4D4D',
  warning: '#FFA800',
};

const ACTION_COLORS: Record<string, string> = {
  sign: C.accent,
  watchlist: C.warning,
  pass: C.negative,
  monitor: C.dim,
};

const CONFIDENCE_LABELS: Record<string, string> = {
  high: '●●●',
  medium: '●●○',
  low: '●○○',
};

export function ScoutReportCard({ artistId, artistName, userId }: ScoutReportCardProps) {
  const [report, setReport] = useState<ScoutReportData | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const fetchReport = useCallback((forceRefresh = false) => {
    setIsLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set('name', artistName);
    if (userId) params.set('userId', userId);
    if (forceRefresh) params.set('refresh', '1');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    const endpointArtistId = artistId || '_';

    fetchApiResponse(`/api/artists/${endpointArtistId}/scout-report?${params}`, {
      signal: controller.signal,
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error(data.reason || data.error || 'unavailable');
        }
        return data;
      })
      .then((data) => {
        // Unwrap: API returns { report: {...}, fromCache, latencyMs }
        const reportData: ScoutReportData | undefined = data.report || (data.headline ? data : undefined);
        if (reportData) {
          setReport(reportData);
          setFromCache(!!data.fromCache);
          return;
        }
        setError('unavailable');
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') {
          setError('rate_limit');
        } else if (err.message === 'api_credits') {
          setError('credits');
        } else if (err.message === 'rate_limit') {
          setError('rate_limit');
        } else {
          setError('unavailable');
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        setIsLoading(false);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [artistId, artistName, userId]);

  useEffect(() => {
    const cleanup = fetchReport();
    return cleanup;
  }, [fetchReport]);

  // Feedback handler (logs to console for eval — wire to backend later)
  const handleFeedback = (val: 'up' | 'down') => {
    setFeedback(val);
    console.log('[ScoutReport] feedback', { artistName, action: val, reportId: report?.generatedAt });
  };

  return (
    <div style={{
      background: C.surface,
      border: `1px solid ${C.border}`,
      borderRadius: 8,
      padding: '12px 14px',
      marginTop: 12,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <FileSearch size={12} color={C.accent} />
        <span style={{
          fontSize: 9,
          fontWeight: 600,
          color: C.dim,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
        }}>
          Scout Report
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginLeft: 'auto' }}>
          <SpecialistFace specialist={JORDAN} entitled size={20} showIdentity={false} />
          <span style={{ fontSize: 8, color: C.dim, opacity: 0.55 }}>
            Jordan Ellis, A&R
          </span>
        </div>
        {/* Refresh */}
        {!isLoading && (
          <button
            onClick={() => fetchReport(true)}
            style={{
              background: 'none',
              border: 'none',
              color: C.dim,
              cursor: 'pointer',
              fontSize: 11,
              padding: 0,
              marginLeft: 6,
              opacity: 0.5,
            }}
            title="Refresh analysis"
          >
            ↺
          </button>
        )}
      </div>

      {/* Loading */}
      {isLoading && <ScoutReportSkeleton />}

      {/* Degraded state — user-facing language only. The page around this card is polished;
          a card that suddenly reads like a system log ("Rate limited", "credits") breaks that
          illusion and signals an internal failure mode the user has no use for. Every variant
          reads as the same calm "we're refreshing this" message — only the underlying state
          (and whether retry is worth offering) differs. */}
      {!isLoading && error && (
        <div>
          <p style={{ fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif", fontSize: 12, fontWeight: 600, color: C.tp, margin: '0 0 4px 0', lineHeight: 1.5 }}>
            Scout Report temporarily unavailable
          </p>
          <p style={{ fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif", fontSize: 11, color: C.muted, margin: 0, lineHeight: 1.6 }}>
            {error === 'credits'
              ? "We're refreshing this read. Check back shortly."
              : "We're refreshing this read. Try again in a moment."}
          </p>
          {error !== 'credits' && (
            <button
              onClick={() => fetchReport()}
              className="active:scale-[0.97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-sm"
              style={{ marginTop: 8, fontSize: 9, fontWeight: 700, color: C.accent, background: 'none', border: 'none', cursor: 'pointer', padding: 0, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Report */}
      {!isLoading && !error && report?.headline && (() => {
        const r = report;
        return (
          <div>
            {/* Headline — the single most important read. Always visible, never buried under
                tags or a long paragraph. Everything else is one tap away. */}
            <p style={{
              fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
              fontSize: 12,
              fontWeight: 600,
              color: C.tp,
              margin: '0 0 8px 0',
              lineHeight: 1.5,
            }}>
              {r.headline}
            </p>

            {/* Persistent AI-authorship disclosure — visible whenever the headline is visible,
                never buried behind the expand toggle. Tooltip surfaces the full-form copy. */}
            {STAFF_DISCLOSURE && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6, marginTop: 2 }}>
                <span style={{ fontSize: 9, color: C.dim, lineHeight: 1.5, opacity: 0.75 }}>
                  {STAFF_DISCLOSURE}
                </span>
                <InfoTooltip content={STAFF_DISCLOSURE_EXPANDED} maxWidth={300} />
              </div>
            )}

            {/* Read full analysis — collapses the action/confidence/tags row, full summary,
                bull/risk/roster-fit, and feedback behind one disclosure. The rail should read
                as a verdict first, an analyst note second. */}
            <button
              onClick={() => setExpanded(e => !e)}
              className="active:scale-[0.97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-sm"
              style={{
                background: 'none',
                border: 'none',
                fontSize: 9,
                fontWeight: 700,
                color: C.accent,
                cursor: 'pointer',
                padding: 0,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                opacity: 0.85,
              }}
            >
              {expanded ? 'Show less' : 'Read full analysis'}
            </button>

            {/* Expanded section */}
            {expanded && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {/* Action + Confidence + signal tags */}
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: ACTION_COLORS[r.action] || C.muted,
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    padding: '2px 6px',
                    border: `1px solid ${ACTION_COLORS[r.action] || C.border}`,
                    borderRadius: 3,
                  }}>
                    {r.action}
                  </span>
                  <span style={{ fontSize: 9, color: C.dim, opacity: 0.7 }}>
                    {CONFIDENCE_LABELS[r.confidence]}
                  </span>
                  {r.signalTags?.map((tag, i) => (
                    <span key={i} style={{
                      fontSize: 8,
                      color: C.dim,
                      background: C.surface2,
                      padding: '2px 5px',
                      borderRadius: 3,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}>
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Summary */}
                <p style={{
                  fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
                  fontSize: 11,
                  color: C.muted,
                  margin: 0,
                  lineHeight: 1.65,
                }}>
                  {r.summary}
                </p>

                <ScoutSection label="BULL CASE" text={r.bullCase} color={C.positive} />
                <ScoutSection label="RISK" text={r.riskCase} color={C.negative} />
                {r.rosterFit && (
                  <ScoutSection label="ROSTER FIT" text={r.rosterFit} color={C.accent} />
                )}

                {/* Feedback */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingTop: 2 }}>
                  <span style={{ fontSize: 8, color: C.dim, opacity: 0.5, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {fromCache ? 'CACHED' : 'LIVE'}
                  </span>
                  <button
                    onClick={() => handleFeedback('up')}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 11, padding: 0, marginLeft: 'auto',
                      opacity: feedback === 'up' ? 1 : 0.4,
                      color: feedback === 'up' ? C.accent : C.dim,
                    }}
                    title="Helpful"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => handleFeedback('down')}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 11, padding: 0,
                      opacity: feedback === 'down' ? 1 : 0.4,
                      color: feedback === 'down' ? C.negative : C.dim,
                    }}
                    title="Not helpful"
                  >
                    ↓
                  </button>
                </div>

                {/* Disclosure is rendered persistently above (not inside this expanded block). */}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

function ScoutSection({ label, text, color }: { label: string; text: string; color: string }) {
  return (
    <div>
      <div style={{ fontSize: 8, color, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 3 }}>
        {label}
      </div>
      <p style={{ fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif", fontSize: 11, color: '#AAAAAA', margin: 0, lineHeight: 1.6 }}>
        {text}
      </p>
    </div>
  );
}

function ScoutReportSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 2 }}>
        {[40, 60, 80].map((w, i) => (
          <div key={i} style={{ height: 16, width: w, background: '#1E1E1E', borderRadius: 3 }} className="scout-skeleton" />
        ))}
      </div>
      {[100, 90, 75, 60].map((w, i) => (
        <div key={i} style={{ height: 10, width: `${w}%`, background: '#1E1E1E', borderRadius: 3 }} className="scout-skeleton" />
      ))}
      <style>{`
        @keyframes scoutPulse { 0%,100%{opacity:.3} 50%{opacity:.7} }
        .scout-skeleton { animation: scoutPulse 1.4s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
