import React from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Power,
  Video,
  VideoOff,
} from 'lucide-react';

export const MeetingControls = ({
  isMicEnabled,
  isCameraEnabled,
  isChatOpen,
  unreadCount = 0,
  isHost = false,
  isTogglingMic = false,
  isTogglingCamera = false,
  isLeaving = false,
  onToggleMic,
  onToggleCamera,
  onToggleChat,
  onLeave,
  onEndMeeting,
}) => {
  return (
    <div className="border-t border-slate-200 bg-white px-3 py-3 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleMic}
          disabled={isTogglingMic}
          aria-label={isMicEnabled ? 'Mute microphone' : 'Unmute microphone'}
          title={isMicEnabled ? 'Mute microphone' : 'Unmute microphone'}
          className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 ${
            isMicEnabled
              ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
          }`}
        >
          {isMicEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          <span className="hidden sm:inline">{isMicEnabled ? 'Mute' : 'Unmute'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          disabled={isTogglingCamera}
          aria-label={isCameraEnabled ? 'Turn off camera' : 'Turn on camera'}
          title={isCameraEnabled ? 'Turn off camera' : 'Turn on camera'}
          className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 ${
            isCameraEnabled
              ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
          }`}
        >
          {isCameraEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          <span className="hidden sm:inline">{isCameraEnabled ? 'Stop Video' : 'Start Video'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleChat}
          aria-label={isChatOpen ? 'Close chat panel' : 'Open chat panel'}
          className={`relative inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
            isChatOpen
              ? 'border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100'
              : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span className="hidden sm:inline">Chat</span>
          {!isChatOpen && unreadCount > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <div className="mx-1 hidden h-7 w-px bg-slate-200 sm:block" />

        <button
          type="button"
          onClick={onLeave}
          disabled={isLeaving}
          aria-label="Leave meeting"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-60"
        >
          <PhoneOff className="h-4 w-4" />
          <span>Leave</span>
        </button>

        {isHost && (
          <button
            type="button"
            onClick={onEndMeeting}
            disabled={isLeaving}
            aria-label="End meeting for everyone"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-transparent bg-red-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60"
          >
            <Power className="h-4 w-4" />
            <span className="hidden sm:inline">End Meeting</span>
          </button>
        )}
      </div>
    </div>
  );
};
