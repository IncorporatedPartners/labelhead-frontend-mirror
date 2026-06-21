import React, { useState } from 'react';
import { Plus, Check, Loader2, X } from 'lucide-react';
import { useRoster } from '../context/RosterContext';
import { useArtistImage } from '../context/ArtistImageContext';
import type { Artist } from '../types/database';

interface SignableArtistCardProps {
  artist: Artist;
  onSigned?: () => void;
}

export const SignableArtistCard: React.FC<SignableArtistCardProps> = ({ artist, onSigned }) => {
  const { signArtist, rosterArtists, isLocked } = useRoster();
  const [isSigning, setIsSigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if artist is already in roster
  const isInRoster = rosterArtists.some((a) => a.id === artist.id);
  const rosterFull = rosterArtists.length >= 5;

  // Get Spotify image
  const spotifyImage = useArtistImage(artist.name, 'md', artist.image_md || undefined);
  const imageUrl = spotifyImage || artist.image_md || artist.image_lg || artist.image_sm;

  const handleSign = async () => {
    if (isSigning || isInRoster || isLocked) return;

    setIsSigning(true);
    setError(null);

    const result = await signArtist(artist);

    if (result.success) {
      onSigned?.();
    } else {
      setError(result.error || 'Failed to sign');
      setTimeout(() => setError(null), 3000);
    }

    setIsSigning(false);
  };

  return (
    <div className="bg-[#0D0D0D] border border-[#1A1A1A] rounded-xl p-4 hover:border-[#2A2A2A] transition-all group">
      <div className="flex items-center gap-4">
        {/* Artist Image */}
        <div className="relative w-16 h-16 shrink-0">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={artist.name}
              className="w-full h-full rounded-lg object-cover grayscale group-hover:grayscale-0 transition-all"
            />
          ) : (
            <div className="w-full h-full rounded-lg bg-[#1A1A1A] flex items-center justify-center text-[#444444]">
              ?
            </div>
          )}
          {isInRoster && (
            <div className="absolute -top-1 -right-1 bg-[#00E5FF] rounded-full p-0.5">
              <Check className="w-3 h-3 text-black" />
            </div>
          )}
        </div>

        {/* Artist Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold">{artist.name}</h3>
          <div className="flex items-center gap-2 mt-1">
            {artist.genres && artist.genres.length > 0 && (
              <span className="text-[10px] text-[#666666] uppercase tracking-wider">
                {artist.genres[0]}
              </span>
            )}
            {artist.popularity && (
              <span className="text-[10px] text-[#00E5FF]">
                Pop: {artist.popularity}
              </span>
            )}
          </div>
        </div>

        {/* Sign Button */}
        <button
          onClick={handleSign}
          disabled={isSigning || isInRoster || isLocked || rosterFull}
          className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all ${
            isInRoster
              ? 'bg-[#00E5FF]/10 text-[#00E5FF] cursor-default'
              : isLocked || rosterFull
              ? 'bg-[#1A1A1A] text-[#444444] cursor-not-allowed'
              : 'bg-[#00E5FF] text-black hover:bg-[#00E5FF]/90'
          }`}
        >
          {isSigning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isInRoster ? (
            <>
              <Check className="w-4 h-4" />
              Signed
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Sign
            </>
          )}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-3 flex items-center gap-2 text-red-400 text-xs">
          <X className="w-3 h-3" />
          {error}
        </div>
      )}
    </div>
  );
};
