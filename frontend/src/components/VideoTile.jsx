import React from 'react';
import { ParticipantTile, isTrackReference } from '@livekit/components-react';
import { MicOff, VideoOff } from 'lucide-react';
import { getInitials } from '../utils/formatters.js';

export const VideoTile = ({
  trackRef,
  participantName = 'Participant',
  isLocal = false,
  isMicMuted = false,
  isCameraOff = false,
  variant = 'primary',
}) => {
  const hasVideo =
    trackRef && isTrackReference(trackRef) && !trackRef.publication.isMuted && !isCameraOff;

  const badgeLabel = isLocal ? `${participantName} (You)` : participantName;

  const containerClasses =
    variant === 'pip'
      ? 'h-32 w-44 sm:h-36 sm:w-52 rounded-xl border-2 border-white shadow-card bg-slate-100'
      : 'h-full w-full min-h-[260px] rounded-2xl border border-slate-200 bg-slate-100 shadow-soft';

  return (
    <div className={`relative overflow-hidden ${containerClasses}`}>
      {hasVideo ? (
        <div
          className={`h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover ${
            isLocal ? '[&_video]:-scale-x-100' : ''
          }`}
        >
          <ParticipantTile
            trackRef={trackRef}
            disableSpeakingIndicator
            className="h-full w-full !border-0 !bg-transparent [&_.lk-participant-metadata]:hidden"
          />
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-50 to-slate-100 p-4 text-center">
          <div
            className={`flex items-center justify-center rounded-full font-semibold text-white shadow-sm ${
              isLocal ? 'bg-brand-600' : 'bg-navy-700'
            } ${variant === 'pip' ? 'h-12 w-12 text-base' : 'h-20 w-20 text-2xl'}`}
          >
            {getInitials(participantName)}
          </div>
          {variant !== 'pip' && (
            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
              <VideoOff className="h-4 w-4" />
              <span>Camera is off</span>
            </div>
          )}
        </div>
      )}

      {/* Subtle corner badge clearly distinguishing local vs remote participant */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="inline-flex max-w-[85%] items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-900 shadow-sm backdrop-blur-sm border border-slate-200/80">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isLocal ? 'bg-brand-600' : 'bg-emerald-500'
            }`}
          />
          <span className="truncate">{badgeLabel}</span>
          {isMicMuted && <MicOff className="h-3.5 w-3.5 shrink-0 text-red-600" />}
        </div>
      </div>
    </div>
  );
};
