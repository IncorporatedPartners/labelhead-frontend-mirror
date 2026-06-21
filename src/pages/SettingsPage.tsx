import React, { useState, useEffect, useRef } from 'react';
import { User, Ticket, Copy, Check, RefreshCw, AlertCircle, Camera, ImagePlus, X, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabase';
import { validateHandle, normalizeHandle } from '../lib/handleGenerator';

type Tab = 'profile' | 'invites';

export const SettingsPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('profile');

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
        <p className="text-[#888888]">Manage your profile and invite codes</p>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 border-b border-[#1A1A1A]">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'profile'
              ? 'text-[#00E5FF] border-[#00E5FF]'
              : 'text-[#888888] border-transparent hover:text-white'
          }`}
        >
          <User className="w-4 h-4" />
          Profile
        </button>
        <button
          onClick={() => setActiveTab('invites')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'invites'
              ? 'text-[#00E5FF] border-[#00E5FF]'
              : 'text-[#888888] border-transparent hover:text-white'
          }`}
        >
          <Ticket className="w-4 h-4" />
          Invite Codes
          {profile?.referral_codes_remaining && profile.referral_codes_remaining > 0 && (
            <span className="bg-[#00E5FF]/10 text-[#00E5FF] text-[10px] font-bold px-1.5 py-0.5 rounded">
              {profile.referral_codes_remaining}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' && <ProfileTab />}
      {activeTab === 'invites' && <InvitesTab />}
    </div>
  );
};

const ProfileTab: React.FC = () => {
  const { profile, user, refreshProfile, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [handle, setHandle] = useState(profile?.handle || '');
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [coverUrl, setCoverUrl] = useState(profile?.cover_url || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [canChangeHandle, setCanChangeHandle] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [showAvatarInput, setShowAvatarInput] = useState(false);
  const [showCoverInput, setShowCoverInput] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setHandle(profile.handle);
      setDisplayName(profile.display_name || '');
      setAvatarUrl(profile.avatar_url || '');
      setCoverUrl(profile.cover_url || '');
      checkCanChangeHandle();
    } else if (user && !authLoading) {
      // Profile missing but user authenticated — auto-retry once
      refreshProfile();
    }
  }, [profile, user, authLoading]);

  // Retry loading profile
  const handleRetryProfile = async () => {
    setIsRetrying(true);
    setError(null);
    await refreshProfile();
    setIsRetrying(false);
  };

  const checkCanChangeHandle = async () => {
    if (!user) return;

    try {
      const { data, error: rpcError } = await supabase.rpc('can_change_handle', { p_user_id: user.id } as Record<string, unknown>);
      if (rpcError) {
        console.warn('[Settings] can_change_handle RPC failed:', rpcError.message);
        // Default to allowing handle change if RPC doesn't exist
        setCanChangeHandle(true);
        return;
      }
      setCanChangeHandle(Boolean(data) ?? false);
    } catch (err) {
      console.warn('[Settings] can_change_handle exception:', err);
      setCanChangeHandle(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!profile) {
      setError('Profile not loaded yet. Please try refreshing.');
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      const normalizedHandle = normalizeHandle(handle);
      const validation = validateHandle(normalizedHandle);

      if (!validation.valid) {
        setError(validation.error || 'Invalid handle');
        setIsSaving(false);
        return;
      }

      // Check if handle changed
      const handleChanged = normalizedHandle !== profile.handle;

      if (handleChanged && !canChangeHandle) {
        setError('You can only change your handle once per cycle');
        setIsSaving(false);
        return;
      }

      // Update profile
      if (handleChanged) {
        const { error: handleError } = await supabase.rpc('update_user_handle', {
          p_user_id: user.id,
          p_new_handle: normalizedHandle,
        } as Record<string, unknown>);

        if (handleError) {
          if (handleError.message.includes('already taken')) {
            setError('This handle is already taken');
          } else {
            setError(handleError.message);
          }
          setIsSaving(false);
          return;
        }
      }

      // Update display name (always works)
      const { error: updateError } = await supabase
        .from('users')
        .update({
          display_name: displayName || null,
        } as Record<string, unknown>)
        .eq('id', user.id);

      if (updateError) {
        console.error('[Settings] Failed to update display_name:', updateError);
        setError('Failed to update profile: ' + updateError.message);
        setIsSaving(false);
        return;
      }

      // Update avatar/cover (always attempt — user may be clearing a value)
      const { error: mediaError } = await supabase
        .from('users')
        .update({
          avatar_url: avatarUrl || null,
          cover_url: coverUrl || null,
        } as Record<string, unknown>)
        .eq('id', user.id);

      if (mediaError) {
        console.warn('[Settings] Avatar/cover update failed (columns may not exist):', mediaError.message);
        // Don't fail the whole save - just warn
      }

      await refreshProfile();
      setSuccess('Profile updated successfully');
      toast('Profile updated successfully.', 'success');
      checkCanChangeHandle();
    } catch (err) {
      console.error('[Settings] Exception during save:', err);
      setError('An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const daysUntilHandleChange = () => {
    if (!profile?.handle_changed_at) return 0;
    const lastChange = new Date(profile.handle_changed_at);
    const nextChange = new Date(lastChange.getTime() + 7 * 24 * 60 * 60 * 1000);
    const now = new Date();
    const diff = nextChange.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
  };

  // Show loading/error state when profile is missing
  if (authLoading) {
    return (
      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6 text-center">
        <RefreshCw className="w-6 h-6 text-[#00E5FF] mx-auto mb-3 animate-spin" />
        <p className="text-[#888888]">Loading profile...</p>
      </div>
    );
  }

  if (!profile && user) {
    const handleCreateProfile = async () => {
      setIsRetrying(true);
      setError(null);
      try {
        // Try to create a profile if one doesn't exist
        const adjectives = ['swift', 'bold', 'keen', 'wise', 'dark', 'bright', 'rare', 'vast'];
        const nouns = ['scout', 'vinyl', 'label', 'sound', 'wave', 'pulse', 'beat', 'bass'];
        const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
        const noun = nouns[Math.floor(Math.random() * nouns.length)];
        const num = Math.floor(Math.random() * 999);
        const generatedHandle = `${adj}${noun}${num}`;

        const { error: insertError } = await supabase.from('users').upsert({
          id: user.id,
          email: user.email || '',
          handle: generatedHandle,
          display_name: generatedHandle,
          tier: 'founding',
        } as Record<string, unknown>, { onConflict: 'id' });

        if (insertError && insertError.code !== '23505') {
          console.error('[Settings] Profile creation failed:', insertError);
        }

        await refreshProfile();
      } catch (err) {
        console.error('[Settings] Error creating profile:', err);
      }
      setIsRetrying(false);
    };

    return (
      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6">
        <div className="text-center py-8">
          <AlertCircle className="w-10 h-10 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-white font-semibold mb-2">Profile Not Loaded</h3>
          <p className="text-[#888888] text-sm mb-4">
            We couldn't load your profile data. This might be a temporary issue.
          </p>
          <p className="text-[#666666] text-xs mb-6">
            Logged in as: {user.email}
          </p>
          <div className="flex items-center gap-3 justify-center">
            <button
              onClick={handleRetryProfile}
              disabled={isRetrying}
              className="bg-[#00E5FF] text-black font-bold py-2 px-6 rounded-lg hover:bg-[#00E5FF]/90 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {isRetrying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Retry Loading
                </>
              )}
            </button>
            <button
              onClick={handleCreateProfile}
              disabled={isRetrying}
              className="border border-[#00E5FF] text-[#00E5FF] font-bold py-2 px-6 rounded-lg hover:bg-[#00E5FF]/10 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              Create Profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Avatar & Cover Photo Section */}
      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl overflow-hidden">
        {/* Cover Photo */}
        <div className="relative h-32 bg-gradient-to-r from-[#0D0D0D] via-[#1A1A1A] to-[#0D0D0D]">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt="Cover"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Trophy className="w-8 h-8 text-[#333333] mx-auto mb-2" />
                <p className="text-[10px] text-[#444444] uppercase tracking-wider">
                  Top 3 Cover Display
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => setShowCoverInput(!showCoverInput)}
            className="absolute top-3 right-3 p-2 bg-black/50 hover:bg-black/70 rounded-lg transition-colors"
          >
            <ImagePlus className="w-4 h-4 text-white" />
          </button>
          {showCoverInput && (
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-black/80 backdrop-blur-sm">
              <div className="flex gap-2">
                <input
                  ref={coverInputRef}
                  type="url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="Paste cover image URL..."
                  className="flex-1 bg-[#111111] border border-[#333333] rounded-lg py-2 px-3 text-sm text-white placeholder:text-[#555555] focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  onClick={() => setShowCoverInput(false)}
                  className="p-2 hover:bg-[#222222] rounded-lg transition-colors"
                >
                  <X className="w-4 h-4 text-[#888888]" />
                </button>
              </div>
              <p className="text-[9px] text-[#666666] mt-1">
                Cover photos are displayed on the leaderboard for top 3 players
              </p>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="p-6">
          <div className="flex items-end gap-4 -mt-12">
            <div className="relative">
              <div className="w-20 h-20 rounded-xl bg-[#111111] border-4 border-[#0D0D0D] overflow-hidden">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profile?.handle || 'U')}&backgroundColor=111111&textColor=00E5FF`;
                    }}
                  />
                ) : (
                  <img
                    src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profile?.handle || 'U')}&backgroundColor=111111&textColor=00E5FF`}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <button
                onClick={() => setShowAvatarInput(!showAvatarInput)}
                className="absolute -bottom-1 -right-1 p-1.5 bg-[#00E5FF] hover:bg-[#00E5FF]/80 rounded-lg transition-colors"
              >
                <Camera className="w-3 h-3 text-black" />
              </button>
            </div>
            <div className="flex-1 pb-1">
              <h3 className="text-white font-semibold">
                {profile?.display_name || profile?.handle || 'Your Label'}
              </h3>
              <p className="text-[#666666] text-sm">@{profile?.handle || 'handle'}</p>
            </div>
          </div>

          {showAvatarInput && (
            <div className="mt-4 p-3 bg-[#111111] border border-[#222222] rounded-lg">
              <label className="block text-[10px] font-medium text-[#888888] uppercase tracking-wider mb-2">
                Avatar URL
              </label>
              <div className="flex gap-2">
                <input
                  ref={avatarInputRef}
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/your-avatar.jpg"
                  className="flex-1 bg-[#0D0D0D] border border-[#222222] rounded-lg py-2 px-3 text-sm text-white placeholder:text-[#444444] focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  onClick={() => {
                    setAvatarUrl('');
                    setShowAvatarInput(false);
                  }}
                  className="px-3 py-2 text-xs text-[#888888] hover:text-white transition-colors"
                >
                  Clear
                </button>
              </div>
              <p className="text-[9px] text-[#666666] mt-2">
                Paste a URL to an image. Recommended: square image, at least 200x200px
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-6">Edit Profile</h2>

        <div className="space-y-5">
          {/* Handle */}
          <div>
            <label className="block text-[11px] font-medium text-[#888888] uppercase tracking-wider mb-2">
              Handle
            </label>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value.toLowerCase())}
              placeholder="your-handle"
              disabled={!canChangeHandle}
              className="w-full bg-[#111111] border border-[#222222] rounded-lg py-3 px-4 text-white placeholder:text-[#444444] focus:border-[#00E5FF] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {!canChangeHandle && profile?.handle_changed_at && (
              <p className="text-[#666666] text-xs mt-2">
                You can change your handle again in {daysUntilHandleChange()} days
              </p>
            )}
            <p className="text-[#666666] text-xs mt-2">
              Your public URL: labelhead.co/u/{handle || 'your-handle'}
            </p>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-[11px] font-medium text-[#888888] uppercase tracking-wider mb-2">
              Label Name (optional)
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Midnight Syndicate"
              className="w-full bg-[#111111] border border-[#222222] rounded-lg py-3 px-4 text-white placeholder:text-[#444444] focus:border-[#00E5FF] focus:outline-none"
            />
            <p className="text-[#666666] text-xs mt-2">
              A custom name for your fictional label. This is optional.
            </p>
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-[11px] font-medium text-[#888888] uppercase tracking-wider mb-2">
              Email
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full bg-[#111111] border border-[#222222] rounded-lg py-3 px-4 text-[#666666] cursor-not-allowed"
            />
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center gap-2 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 flex items-center gap-2 text-green-400 text-sm">
              <Check className="w-4 h-4 shrink-0" />
              {success}
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="bg-[#00E5FF] text-black font-bold py-3 px-6 rounded-lg hover:bg-[#00E5FF]/90 disabled:opacity-50 transition-all"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Account Info */}
      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Account</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-[#666666]">Member since</p>
            <p className="text-white">{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}</p>
          </div>
          <div>
            <p className="text-[#666666]">Tier</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[#00E5FF] capitalize">{profile?.tier || 'Free'}</span>
              {profile?.tier === 'founding' && (
                <span style={{
                  fontSize: 9, color: '#00E5FF',
                  textTransform: 'uppercase', letterSpacing: '0.1em',
                  border: '1px solid rgba(0,229,255,0.25)', padding: '2px 6px',
                  borderRadius: 3,
                }}>
                  FOUNDING SEASON
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const InvitesTab: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [invites, setInvites] = useState<Array<{ code: string; redeemed: boolean; redeemed_at: string | null }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetchInvites();
    // Failsafe: if loading takes > 8s, stop showing loading state
    const timeout = setTimeout(() => setIsLoading(false), 8000);
    return () => clearTimeout(timeout);
  }, [user]);

  const fetchInvites = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('invites')
        .select('code, redeemed_by, redeemed_at, is_active, source')
        .eq('created_by', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[Invites] Query error:', error.message, error.code);
      }

      if (data) {
        const inviteData = data as Array<{ code: string; redeemed_by: string | null; redeemed_at: string | null }>;
        setInvites(
          inviteData.map((inv) => ({
            code: inv.code,
            redeemed: !!inv.redeemed_by,
            redeemed_at: inv.redeemed_at,
          }))
        );
      }
    } catch (err) {
      console.error('[Invites] Exception fetching invites:', err);
    }
    setIsLoading(false);
  };

  const copyCode = async (code: string) => {
    const shareUrl = `https://app.labelhead.co/signup?invite=${code}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedCode(code);
    toast('Invite link copied to clipboard.', 'success');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const unusedInvites = invites.filter((inv) => !inv.redeemed);
  const usedInvites = invites.filter((inv) => inv.redeemed);

  return (
    <div className="space-y-6">
      {/* Unused Codes */}
      <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Your Invite Codes</h2>
            <p className="text-[#666666] text-sm mt-1">Share these with friends to invite them to LabelHead</p>
          </div>
          <button
            onClick={fetchInvites}
            className="text-[#888888] hover:text-white transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-[#666666]">Loading...</div>
        ) : unusedInvites.length === 0 ? (
          <div className="text-center py-8">
            <Ticket className="w-10 h-10 text-[#333333] mx-auto mb-3" />
            <p className="text-[#666666]">No invite codes available</p>
            <p className="text-[#444444] text-sm mt-1">Earn more by finishing in the top 25% each cycle</p>
          </div>
        ) : (
          <div className="space-y-3">
            {unusedInvites.map((invite) => (
              <div
                key={invite.code}
                className="flex items-center justify-between bg-[#111111] border border-[#222222] rounded-lg p-4"
              >
                <code className="text-white text-lg tracking-widest">{invite.code}</code>
                <button
                  onClick={() => copyCode(invite.code)}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${copiedCode === invite.code ? '#00E5FF' : '#2a2a2a'}`,
                    color: copiedCode === invite.code ? '#00E5FF' : '#555',
                    padding: '4px 12px',
                    borderRadius: 4,
                    fontSize: 11,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {copiedCode === invite.code ? (
                    <><Check className="w-3.5 h-3.5" /> COPIED</>
                  ) : (
                    <><Copy className="w-3.5 h-3.5" /> COPY</>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Used Codes */}
      {usedInvites.length > 0 && (
        <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Redeemed Codes</h2>
          <div className="space-y-2">
            {usedInvites.map((invite) => (
              <div
                key={invite.code}
                className="flex items-center justify-between bg-[#111111] border border-[#1A1A1A] rounded-lg p-3 opacity-60"
              >
                <code className="text-[#666666] tracking-widest">{invite.code}</code>
                <span className="text-[#444444] text-xs">
                  Redeemed {invite.redeemed_at ? new Date(invite.redeemed_at).toLocaleDateString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* How to earn more */}
      <div className="bg-[#0D0D0D]/50 border border-[#1A1A1A] rounded-xl p-6">
        <h3 className="text-sm font-semibold text-white mb-3">How to earn more invites</h3>
        <ul className="space-y-2 text-[#888888] text-sm">
          <li className="flex items-start gap-2">
            <span className="text-[#00E5FF]">+1</span>
            Finish in the top 25% on the cycle leaderboard
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#00E5FF]">+2</span>
            Your first referral reaches the top 100
          </li>
        </ul>
      </div>
    </div>
  );
};
