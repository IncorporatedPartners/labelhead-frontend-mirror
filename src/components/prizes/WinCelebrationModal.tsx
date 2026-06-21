import React, { useState } from 'react';
import { Trophy, X, Share2, ChevronRight, Check, AlertCircle } from 'lucide-react';
import type { PrizeClaim, PrizePaymentMethod, PrizeClaimSubmission } from '../../lib/api';

interface WinCelebrationModalProps {
  claim: PrizeClaim;
  onSubmit: (claimId: string, data: PrizeClaimSubmission) => Promise<boolean>;
  onDismiss: () => void;
  submitting?: boolean;
}

const CYAN = '#00E5FF';
const CYAN_DIM = 'rgba(0,229,255,0.15)';
const CYAN_BORDER = 'rgba(0,229,255,0.25)';

const COMPETITION_LABELS: Record<string, string> = {
  window: 'Window',
  cycle: 'Cycle',
  season: 'Founding Season',
};

const PAYMENT_OPTIONS: Array<{ id: PrizePaymentMethod; label: string; placeholder: string; available: (amount: number) => boolean }> = [
  { id: 'venmo',   label: 'Venmo',     placeholder: '@your-venmo',    available: () => true },
  { id: 'cashapp', label: 'Cash App',  placeholder: '$yourcashtag',   available: () => true },
  { id: 'zelle',   label: 'Zelle',     placeholder: 'Email or phone', available: () => true },
  { id: 'check',   label: 'Check by Mail', placeholder: 'Mailing address will be used', available: (amt) => amt >= 2500 },
  { id: 'wire',    label: 'Wire Transfer', placeholder: 'Bank details collected separately', available: (amt) => amt >= 25000 },
];

function ShareButton({ claim }: { claim: PrizeClaim }) {
  const [copied, setCopied] = useState(false);
  const label = claim.competition_label ?? COMPETITION_LABELS[claim.competition_type] ?? claim.competition_type;
  const text = `Just won the ${label} on LabelHead — $${claim.prize_amount.toLocaleString()} for knowing who's next in hip-hop. labelhead.gg`;

  const handleShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleShare}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        border: `1px solid ${CYAN_BORDER}`, borderRadius: 8,
        background: CYAN_DIM, color: CYAN,
        padding: '10px 20px', cursor: 'pointer',
        fontFamily: "'Cabinet Grotesk', sans-serif",
        fontSize: 13, fontWeight: 700, letterSpacing: '0.04em',
        transition: 'opacity 0.15s',
      }}
    >
      {copied ? <Check size={14} /> : <Share2 size={14} />}
      {copied ? 'Copied!' : 'Share the win'}
    </button>
  );
}

type Step = 'celebrate' | 'terms' | 'payment' | 'identity' | 'confirm';

export const WinCelebrationModal: React.FC<WinCelebrationModalProps> = ({
  claim,
  onSubmit,
  onDismiss,
  submitting = false,
}) => {
  const [step, setStep] = useState<Step>('celebrate');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PrizePaymentMethod | null>(null);
  const [paymentHandle, setPaymentHandle] = useState('');
  const [legalName, setLegalName] = useState('');
  const [mailingAddress, setMailingAddress] = useState('');
  const [taxIdLast4, setTaxIdLast4] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const label = claim.competition_label ?? COMPETITION_LABELS[claim.competition_type] ?? claim.competition_type;
  const isSeason = claim.competition_type === 'season';
  const availablePaymentOptions = PAYMENT_OPTIONS.filter(o => o.available(claim.prize_amount));
  const selectedPayment = PAYMENT_OPTIONS.find(o => o.id === paymentMethod);

  const canAdvanceTerms = termsAccepted && ageConfirmed;
  const canAdvancePayment = paymentMethod !== null && (
    paymentMethod === 'wire'
      ? true
      : paymentMethod === 'check'
        ? true
        : paymentHandle.trim().length >= 2
  );
  const canAdvanceIdentity =
    legalName.trim().length >= 2 &&
    mailingAddress.trim().length >= 5 &&
    (!isSeason || taxIdLast4.trim().length === 4);

  const handleSubmit = async () => {
    if (!paymentMethod) return;
    const data: PrizeClaimSubmission = {
      payment_method: paymentMethod,
      payment_handle: paymentMethod === 'wire' ? 'wire-transfer-requested' : paymentHandle.trim(),
      legal_name: legalName.trim(),
      mailing_address: mailingAddress.trim(),
      tax_id_last4: taxIdLast4.trim() || undefined,
    };
    const ok = await onSubmit(claim.id, data);
    if (ok) {
      setSubmitted(true);
      setStep('confirm');
    }
  };

  const overlay: React.CSSProperties = {
    position: 'fixed', inset: 0, zIndex: 9999,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(0,0,0,0.9)', padding: 24,
  };

  const card: React.CSSProperties = {
    width: '100%', maxWidth: 480,
    background: '#111', border: `1px solid ${CYAN_BORDER}`,
    borderRadius: 20, position: 'relative',
    boxShadow: `0 0 80px ${CYAN_DIM}, 0 24px 60px rgba(0,0,0,0.6)`,
    padding: '32px 28px 28px',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#0D0D0D',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10, padding: '12px 14px',
    color: '#F2F0EB', fontSize: 14,
    fontFamily: "'Cabinet Grotesk', sans-serif",
    outline: 'none', boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
    color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase',
    marginBottom: 8,
    fontFamily: "'Cabinet Grotesk', sans-serif",
  };

  const primaryBtn: React.CSSProperties = {
    width: '100%', height: 46,
    background: CYAN, color: '#0A0A0A',
    border: 'none', borderRadius: 10,
    fontFamily: "'Cabinet Grotesk', sans-serif",
    fontSize: 14, fontWeight: 700, letterSpacing: '0.04em',
    cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 20, transition: 'opacity 0.15s',
  };

  return (
    <div style={overlay}>
      <div style={card}>
        {/* Close — only on celebrate step */}
        {step === 'celebrate' && (
          <button
            onClick={onDismiss}
            aria-label="Dismiss"
            style={{
              position: 'absolute', top: 16, right: 16,
              background: 'none', border: 'none', color: '#555',
              cursor: 'pointer', padding: 4,
            }}
          >
            <X size={18} />
          </button>
        )}

        {/* ── STEP: CELEBRATE ── */}
        {step === 'celebrate' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: CYAN_DIM, border: `1px solid ${CYAN_BORDER}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px',
              }}>
                <Trophy size={28} color={CYAN} />
              </div>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
                color: CYAN, textTransform: 'uppercase', marginBottom: 12,
                fontFamily: "'Cabinet Grotesk', sans-serif",
              }}>
                {label} Winner
              </div>
              <h2 style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 40, fontWeight: 900, color: '#F2F0EB',
                margin: '0 0 8px', lineHeight: 1,
              }}>
                ${claim.prize_amount.toLocaleString()}
              </h2>
              <p style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 15, color: 'rgba(255,255,255,0.5)', margin: '0 0 24px',
              }}>
                You had the highest score. The culture saw it first.
              </p>
              <ShareButton claim={claim} />
            </div>

            <div style={{
              margin: '28px 0 0',
              padding: '16px', borderRadius: 12,
              background: 'rgba(0,229,255,0.05)',
              border: `1px solid ${CYAN_BORDER}`,
            }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.5)',
              }}>
                <span>Competition</span>
                <span style={{ color: '#F2F0EB', fontWeight: 600 }}>{label}</span>
              </div>
              <div style={{
                display: 'flex', justifyContent: 'space-between', marginTop: 10,
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.5)',
              }}>
                <span>Your score</span>
                <span style={{ color: CYAN, fontWeight: 700 }}>
                  {claim.score_at_close != null ? `+${Number(claim.score_at_close).toFixed(1)}` : '#1 ranked'}
                </span>
              </div>
              <div style={{
                display: 'flex', justifyContent: 'space-between', marginTop: 10,
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.5)',
              }}>
                <span>Payout</span>
                <span style={{ color: '#00C48C', fontWeight: 700 }}>
                  Same day · payment today
                </span>
              </div>
            </div>

            <button
              onClick={() => setStep('terms')}
              style={primaryBtn}
            >
              Claim Your Prize <ChevronRight size={16} />
            </button>
          </>
        )}

        {/* ── STEP: TERMS ── */}
        {step === 'terms' && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
                color: CYAN, textTransform: 'uppercase', marginBottom: 12,
                fontFamily: "'Cabinet Grotesk', sans-serif",
              }}>
                Prize Terms
              </div>
              <h2 style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 24, fontWeight: 800, color: '#F2F0EB', margin: '0 0 16px',
              }}>
                Before we pay you.
              </h2>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14,
                color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, marginBottom: 16,
              }}>
                <strong style={{ color: '#F2F0EB' }}>Prize pool:</strong> ${claim.prize_amount.toLocaleString()} — funded by LabelHead sponsors. No entry fee was collected from any competitor.
              </div>
              <div style={{
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.45)', lineHeight: 1.6,
              }}>
                Prizes are subject to applicable taxes. Recipients receiving $600 or more in a calendar year will receive an IRS Form 1099-MISC. You are responsible for reporting prize income. LabelHead does not withhold taxes.
              </div>
              {isSeason && (
                <div style={{
                  marginTop: 12, padding: '12px 14px', borderRadius: 10,
                  background: 'rgba(255,168,0,0.08)', border: '1px solid rgba(255,168,0,0.2)',
                  display: 'flex', gap: 10, alignItems: 'flex-start',
                }}>
                  <AlertCircle size={14} color="#FFA800" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 12,
                    color: 'rgba(255,168,0,0.8)', lineHeight: 1.5,
                  }}>
                    Season prize requires a completed W-9 form. We'll contact you at your registered email to collect this before payment.
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  checked: termsAccepted,
                  set: setTermsAccepted,
                  label: 'I have read and agree to the LabelHead Official Rules and prize terms.',
                },
                {
                  checked: ageConfirmed,
                  set: setAgeConfirmed,
                  label: 'I confirm I am 18 years of age or older and eligible to receive this prize.',
                },
              ].map(({ checked, set, label: checkLabel }) => (
                <label
                  key={checkLabel}
                  style={{
                    display: 'flex', gap: 12, alignItems: 'flex-start',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    onClick={() => set(!checked)}
                    style={{
                      width: 20, height: 20, borderRadius: 5,
                      border: `1px solid ${checked ? CYAN : 'rgba(255,255,255,0.2)'}`,
                      background: checked ? CYAN : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, marginTop: 2, cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {checked && <Check size={12} color="#0A0A0A" />}
                  </div>
                  <span style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                    color: 'rgba(255,255,255,0.6)', lineHeight: 1.5,
                  }}>
                    {checkLabel}
                  </span>
                </label>
              ))}
            </div>

            <button
              onClick={() => setStep('payment')}
              disabled={!canAdvanceTerms}
              style={{ ...primaryBtn, opacity: canAdvanceTerms ? 1 : 0.35, cursor: canAdvanceTerms ? 'pointer' : 'not-allowed' }}
            >
              Continue <ChevronRight size={16} />
            </button>

            <button onClick={onDismiss} style={{
              display: 'block', width: '100%', background: 'none', border: 'none',
              fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 12, color: '#444',
              cursor: 'pointer', marginTop: 12, textAlign: 'center',
            }}>
              I'll claim later
            </button>
          </>
        )}

        {/* ── STEP: PAYMENT ── */}
        {step === 'payment' && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
                color: CYAN, textTransform: 'uppercase', marginBottom: 12,
                fontFamily: "'Cabinet Grotesk', sans-serif",
              }}>
                Payment Method
              </div>
              <h2 style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 24, fontWeight: 800, color: '#F2F0EB', margin: '0 0 6px',
              }}>
                How do you want to get paid?
              </h2>
              <p style={{
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.4)', margin: 0,
              }}>
                Payment sent same day after verification.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {availablePaymentOptions.map(option => (
                <button
                  key={option.id}
                  onClick={() => setPaymentMethod(option.id)}
                  style={{
                    background: paymentMethod === option.id ? CYAN_DIM : '#0D0D0D',
                    border: `1px solid ${paymentMethod === option.id ? CYAN_BORDER : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: 10, padding: '14px 16px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  <span style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14, fontWeight: 600,
                    color: paymentMethod === option.id ? CYAN : '#F2F0EB',
                  }}>
                    {option.label}
                  </span>
                  {paymentMethod === option.id && <Check size={16} color={CYAN} />}
                </button>
              ))}
            </div>

            {paymentMethod && paymentMethod !== 'wire' && (
              <div style={{ marginTop: 20 }}>
                <label style={labelStyle}>
                  {paymentMethod === 'venmo' ? 'Venmo @handle' :
                   paymentMethod === 'cashapp' ? 'Cash App $cashtag' :
                   paymentMethod === 'check' ? 'Confirm mailing address (collected next step)' :
                   'Zelle email or phone number'}
                </label>
                {paymentMethod !== 'check' && (
                  <input
                    type="text"
                    value={paymentHandle}
                    onChange={e => setPaymentHandle(e.target.value)}
                    placeholder={selectedPayment?.placeholder ?? ''}
                    style={inputStyle}
                    autoFocus
                  />
                )}
                {paymentMethod === 'check' && (
                  <div style={{
                    padding: '12px 14px', borderRadius: 10,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    fontSize: 13, color: 'rgba(255,255,255,0.4)',
                  }}>
                    Check will be mailed to the address you provide in the next step.
                  </div>
                )}
              </div>
            )}

            {paymentMethod === 'wire' && (
              <div style={{
                marginTop: 20, padding: '14px', borderRadius: 10,
                background: 'rgba(255,168,0,0.06)', border: '1px solid rgba(255,168,0,0.15)',
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,168,0,0.7)', lineHeight: 1.5,
              }}>
                Wire instructions will be sent to your registered email after your claim is verified.
              </div>
            )}

            <button
              onClick={() => setStep('identity')}
              disabled={!canAdvancePayment}
              style={{ ...primaryBtn, opacity: canAdvancePayment ? 1 : 0.35, cursor: canAdvancePayment ? 'pointer' : 'not-allowed' }}
            >
              Continue <ChevronRight size={16} />
            </button>
          </>
        )}

        {/* ── STEP: IDENTITY ── */}
        {step === 'identity' && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '0.14em',
                color: CYAN, textTransform: 'uppercase', marginBottom: 12,
                fontFamily: "'Cabinet Grotesk', sans-serif",
              }}>
                Identity Verification
              </div>
              <h2 style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 24, fontWeight: 800, color: '#F2F0EB', margin: '0 0 6px',
              }}>
                One last step.
              </h2>
              <p style={{
                fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 13,
                color: 'rgba(255,255,255,0.4)', margin: 0,
              }}>
                Required for prize disbursement and tax reporting.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={labelStyle}>Legal Name (as it appears on government ID)</label>
                <input
                  type="text"
                  value={legalName}
                  onChange={e => setLegalName(e.target.value)}
                  placeholder="Full legal name"
                  style={inputStyle}
                  autoFocus
                />
              </div>

              <div>
                <label style={labelStyle}>Mailing Address</label>
                <textarea
                  value={mailingAddress}
                  onChange={e => setMailingAddress(e.target.value)}
                  placeholder={"Street address\nCity, State ZIP\nCountry"}
                  rows={3}
                  style={{ ...inputStyle, resize: 'none', lineHeight: 1.6 }}
                />
              </div>

              {isSeason ? (
                <div>
                  <label style={labelStyle}>Last 4 of SSN / ITIN</label>
                  <input
                    type="text"
                    value={taxIdLast4}
                    onChange={e => setTaxIdLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="XXXX"
                    maxLength={4}
                    style={{ ...inputStyle, letterSpacing: '0.3em', width: 100 }}
                  />
                  <div style={{
                    marginTop: 8, fontFamily: "'Cabinet Grotesk', sans-serif",
                    fontSize: 11, color: 'rgba(255,255,255,0.3)', lineHeight: 1.5,
                  }}>
                    Required for W-9 compliance. Full SSN collected by secure form before payment.
                  </div>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>Last 4 of SSN / ITIN (optional for identity verification)</label>
                  <input
                    type="text"
                    value={taxIdLast4}
                    onChange={e => setTaxIdLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="XXXX"
                    maxLength={4}
                    style={{ ...inputStyle, letterSpacing: '0.3em', width: 100 }}
                  />
                </div>
              )}
            </div>

            <div style={{
              marginTop: 16, padding: '10px 12px', borderRadius: 8,
              background: 'rgba(255,255,255,0.03)',
              fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11,
              color: 'rgba(255,255,255,0.3)', lineHeight: 1.5,
            }}>
              Your information is used solely for prize payment and required tax reporting. It is not shared with third parties or used for marketing.
            </div>

            <button
              onClick={handleSubmit}
              disabled={!canAdvanceIdentity || submitting}
              style={{
                ...primaryBtn,
                opacity: canAdvanceIdentity && !submitting ? 1 : 0.35,
                cursor: canAdvanceIdentity && !submitting ? 'pointer' : 'not-allowed',
              }}
            >
              {submitting ? 'Submitting…' : 'Submit Claim'}
              {!submitting && <ChevronRight size={16} />}
            </button>
          </>
        )}

        {/* ── STEP: CONFIRM ── */}
        {step === 'confirm' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'rgba(0,196,140,0.15)', border: '1px solid rgba(0,196,140,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px',
              }}>
                <Check size={28} color="#00C48C" />
              </div>
              <h2 style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 26, fontWeight: 800, color: '#F2F0EB', margin: '0 0 12px',
              }}>
                Claim submitted.
              </h2>
              <p style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                fontSize: 15, color: 'rgba(255,255,255,0.5)', margin: '0 0 24px',
              }}>
                We're processing your payment now. You'll receive a confirmation email once it's on the way.
              </p>
            </div>

            <div style={{
              padding: '20px', borderRadius: 12,
              background: 'rgba(0,229,255,0.04)',
              border: `1px solid ${CYAN_BORDER}`,
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 0' }}>
                {[
                  { label: 'Prize', value: `$${claim.prize_amount.toLocaleString()}` },
                  { label: 'Competition', value: label },
                  { label: 'Payment', value: PAYMENT_OPTIONS.find(o => o.id === paymentMethod)?.label ?? paymentMethod },
                  { label: 'ETA', value: 'Today' },
                ].map(({ label: l, value }) => (
                  <div key={l}>
                    <div style={{
                      fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 10,
                      color: 'rgba(255,255,255,0.35)', fontWeight: 700,
                      letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4,
                    }}>{l}</div>
                    <div style={{
                      fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14,
                      color: '#F2F0EB', fontWeight: 600,
                    }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={onDismiss}
              style={primaryBtn}
            >
              Back to LabelHead
            </button>
          </>
        )}

        {/* Step dots */}
        {step !== 'confirm' && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 20 }}>
            {(['celebrate', 'terms', 'payment', 'identity'] as Step[]).map((s, i) => {
              const steps: Step[] = ['celebrate', 'terms', 'payment', 'identity'];
              const current = steps.indexOf(step);
              const past = i < current;
              const active = s === step;
              return (
                <div key={s} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: active ? CYAN : past ? CYAN : '#333',
                  opacity: active ? 1 : past ? 0.5 : 1,
                  transition: 'all 0.2s',
                }} />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
