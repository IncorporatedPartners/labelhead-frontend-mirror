import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Header } from '../../components/Header';
import { useAuth } from '../../context/AuthContext';
import { fetchApiResponse } from '../../lib/api';
import type { LeagueFormat } from '../../types/legacy';
import { FORMAT_DISPLAY } from '../../types/legacy';

type Step = 1 | 2;

interface FormState {
  name: string;
  description: string;
  format: LeagueFormat;
  max_competitors: number;
  is_public: boolean;
}

const INITIAL_FORM: FormState = {
  name: '',
  description: '',
  format: 'HYBRID',
  max_competitors: 20,
  is_public: true,
};

export const LegacyCreatePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedArtist = searchParams.get('artist');

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
        <Header />
        <div className="mx-auto max-w-[600px] px-5 py-16 text-center">
          <p className="text-[14px] text-text-muted">
            Sign in to create a Legacy League.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-full border border-brand-accent px-6 py-2.5 text-[12px] font-[600] uppercase tracking-[0.1em] text-brand-accent hover:bg-brand-accent/10 active:scale-[0.97]"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const handleCreate = async () => {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetchApiResponse('/api/legacy/leagues', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          pre_selected_artist_id: preSelectedArtist ?? undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      navigate(`/legacy/leagues/${data.id ?? data.league_id ?? data.league?.id}`);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create league. Try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      <main className="mx-auto max-w-[600px] px-5 py-10 md:px-8">
        <Link
          to="/legacy"
          className="mb-6 inline-block text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
        >
          ← Legacy
        </Link>

        <h1 className="mb-8 font-sans text-[28px] font-[700] text-text-heading">
          Create a Legacy League
        </h1>

        {/* Step indicator */}
        <div className="mb-8 flex items-center gap-3">
          {([1, 2] as Step[]).map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-[700] transition-colors ${
                  s === step
                    ? 'bg-brand-accent text-bg-base'
                    : s < step
                    ? 'bg-bg-elevated text-text-heading'
                    : 'bg-bg-elevated text-text-dim'
                }`}
              >
                {s}
              </div>
              {s < 2 && <div className="h-px w-8 bg-border-default" />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-6">
            {/* League name */}
            <div>
              <label className="mb-2 block text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                League Name <span className="text-brand-accent">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value.slice(0, 60) }))}
                placeholder="Name your league"
                maxLength={60}
                className="w-full rounded-lg border border-border-default bg-bg-input px-4 py-2.5 text-[13px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none"
              />
              <p className="mt-1 text-right text-[10px] text-text-dim">
                {form.name.length}/60
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value.slice(0, 200) }))}
                placeholder="What era are you settling?"
                maxLength={200}
                rows={3}
                className="w-full rounded-lg border border-border-default bg-bg-input px-4 py-2.5 text-[13px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none resize-none"
              />
              <p className="mt-1 text-right text-[10px] text-text-dim">
                {form.description.length}/200
              </p>
            </div>

            {/* Format */}
            <div>
              <label className="mb-2 block text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(['HYBRID', 'FULL_LEGACY'] as LeagueFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, format: fmt }))}
                    className={`rounded-xl border p-4 text-left transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
                      form.format === fmt
                        ? 'border-brand-accent bg-brand-accent/5'
                        : 'border-border-default bg-bg-card hover:border-border-hover'
                    }`}
                  >
                    <p className="font-sans text-[13px] font-[700] text-text-heading">
                      {FORMAT_DISPLAY[fmt]}
                    </p>
                    <p className="mt-1 font-sans text-[11px] text-text-muted">
                      {fmt === 'HYBRID'
                        ? '4 current-artist slots + 1 Legacy slot.'
                        : 'All 5 roster slots are Legacy-eligible. Use this for era-specific competitions.'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Max competitors */}
            <div>
              <label className="mb-2 block text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Max Competitors
              </label>
              <input
                type="number"
                value={form.max_competitors}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    max_competitors: Math.min(100, Math.max(2, parseInt(e.target.value) || 2)),
                  }))
                }
                min={2}
                max={100}
                className="w-32 rounded-lg border border-border-default bg-bg-input px-4 py-2.5 text-[13px] text-text-heading focus:border-border-hover focus:outline-none"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              />
            </div>

            {/* Visibility */}
            <div>
              <label className="mb-2 block text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Visibility
              </label>
              <div className="flex gap-3">
                {[
                  { label: 'Public', value: true },
                  { label: 'Private', value: false },
                ].map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, is_public: opt.value }))}
                    className={`rounded-full border px-4 py-2 text-[11px] font-[600] uppercase tracking-[0.08em] transition-colors active:scale-[0.97] ${
                      form.is_public === opt.value
                        ? 'border-border-hover bg-bg-input text-text-heading'
                        : 'border-border-default text-text-metadata hover:border-border-hover hover:text-text-heading'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Continue */}
            <button
              type="button"
              disabled={!form.name.trim()}
              onClick={() => setStep(2)}
              className="w-full rounded-full bg-brand-accent py-3 text-[13px] font-[700] uppercase tracking-[0.1em] text-bg-base transition-opacity hover:opacity-90 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="rounded-xl border border-border-default bg-bg-card p-6 space-y-4">
              <div>
                <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mb-1">
                  League Name
                </p>
                <p className="font-sans text-[18px] font-[700] text-text-heading">{form.name}</p>
              </div>
              {form.description && (
                <div>
                  <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mb-1">
                    Description
                  </p>
                  <p className="text-[13px] text-text-secondary">{form.description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mb-1">
                    Format
                  </p>
                  <p className="text-[13px] text-text-secondary">{FORMAT_DISPLAY[form.format]}</p>
                </div>
                <div>
                  <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mb-1">
                    Max Competitors
                  </p>
                  <p className="text-[13px] text-text-secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {form.max_competitors}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mb-1">
                    Visibility
                  </p>
                  <p className="text-[13px] text-text-secondary">
                    {form.is_public ? 'Public' : 'Private'}
                  </p>
                </div>
              </div>
            </div>

            {submitError && (
              <p className="text-[12px] text-red-400">{submitError}</p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 rounded-full border border-border-default py-3 text-[13px] font-[600] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:border-border-hover hover:text-text-heading active:scale-[0.97]"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCreate}
                className="flex-1 rounded-full bg-brand-accent py-3 text-[13px] font-[700] uppercase tracking-[0.1em] text-bg-base transition-opacity hover:opacity-90 active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                {submitting ? 'Creating...' : 'Create League'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
