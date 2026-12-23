import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RoomAudioRenderer,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTracks,
} from '@livekit/components-react';
import { ConnectionState, DisconnectReason, RoomEvent, Track } from 'livekit-client';
import { AlertTriangle, Check, Clock, Copy, Users, Wifi, WifiOff } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import { useMeetingDuration } from '../hooks/useMeetingDuration.js';
import { chatService } from '../services/chatService.js';
import { getErrorMessage, getMediaPermissionMessage } from '../utils/errors.js';
import { buildMeetingUrl } from '../utils/formatters.js';
import { Button } from './Button.jsx';
import { ChatPanel } from './ChatPanel.jsx';
import { ConfirmModal } from './ConfirmModal.jsx';
import { MeetingControls } from './MeetingControls.jsx';
import { VideoTile } from './VideoTile.jsx';

const CHAT_TOPIC = 'chat';

const CONNECTION_LABELS = {
  [ConnectionState.Connected]: {
    label: 'Connected',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Wifi,
  },
  [ConnectionState.Connecting]: {
    label: 'Connecting...',
    classes: 'bg-brand-50 text-brand-700 border-brand-200',
    icon: Wifi,
  },
  [ConnectionState.Reconnecting]: {
    label: 'Reconnecting...',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: AlertTriangle,
  },
  [ConnectionState.SignalReconnecting]: {
    label: 'Reconnecting...',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: AlertTriangle,
  },
  [ConnectionState.Disconnected]: {
    label: 'Disconnected',
    classes: 'bg-red-50 text-red-700 border-red-200',
    icon: WifiOff,
  },
};

export const MeetingRoomStage = ({
  meeting,
  currentUser,
  onLeave,
  onEndMeeting,
  onMeetingEndedRemotely,
}) => {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const cameraTracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
    onlySubscribed: false,
  });

  const toast = useToast();
  const { formattedDuration } = useMeetingDuration(meeting.startedAt || meeting.createdAt);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingChat, setIsLoadingChat] = useState(true);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [mediaWarning, setMediaWarning] = useState(null);
  const [isTogglingMic, setIsTogglingMic] = useState(false);
  const [isTogglingCamera, setIsTogglingCamera] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isChatOpenRef = useRef(isChatOpen);
  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setUnreadCount(0);
  }, [isChatOpen]);

  const mergeMessage = useCallback((incoming) => {
    if (!incoming?.id) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) {
        return prev;
      }
      return [...prev, incoming];
    });
  }, []);

  // Load persisted chat history on mount
  const loadChatHistory = useCallback(async () => {
    setIsLoadingChat(true);
    setChatError(null);
    try {
      const history = await chatService.getHistory(meeting.roomId);
      setMessages(history);
    } catch (err) {
      setChatError(getErrorMessage(err, 'Could not load chat history.'));
    } finally {
      setIsLoadingChat(false);
    }
  }, [meeting.roomId]);

  useEffect(() => {
    loadChatHistory();
  }, [loadChatHistory]);

  // Listen to LiveKit data channel for real-time chat & participant lifecycle events
  useEffect(() => {
    if (!room) return;
    const decoder = new TextDecoder();

    const handleDataReceived = (payload, participant, _kind, topic) => {
      if (topic && topic !== CHAT_TOPIC) return;
      try {
        const parsed = JSON.parse(decoder.decode(payload));
        if (parsed?.type === 'chat' && parsed.message?.id) {
          mergeMessage(parsed.message);
          if (
            !isChatOpenRef.current &&
            participant?.identity !== currentUser.id
          ) {
            setUnreadCount((count) => count + 1);
          }
        }
      } catch {
        // Ignore malformed data packets
      }
    };

    const handleParticipantConnected = (participant) => {
      toast.info(`${participant.name || 'A participant'} joined the meeting.`);
    };

    const handleParticipantDisconnected = (participant) => {
      toast.info(`${participant.name || 'A participant'} left the meeting.`);
    };

    const handleMediaDevicesError = (error) => {
      setMediaWarning(getMediaPermissionMessage(error));
    };

    const handleReconnected = () => {
      toast.success('Reconnected to the meeting.');
      loadChatHistory();
    };

    const handleDisconnected = (reason) => {
      if (reason === DisconnectReason.ROOM_DELETED) {
        onMeetingEndedRemotely?.();
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
    room.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
    room.on(RoomEvent.MediaDevicesError, handleMediaDevicesError);
    room.on(RoomEvent.Reconnected, handleReconnected);
    room.on(RoomEvent.Disconnected, handleDisconnected);

    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
      room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
      room.off(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
      room.off(RoomEvent.MediaDevicesError, handleMediaDevicesError);
      room.off(RoomEvent.Reconnected, handleReconnected);
      room.off(RoomEvent.Disconnected, handleDisconnected);
    };
  }, [room, currentUser.id, loadChatHistory, mergeMessage, onMeetingEndedRemotely, toast]);

  const handleToggleMic = async () => {
    if (!localParticipant) return;
    setIsTogglingMic(true);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
      setMediaWarning(null);
    } catch (err) {
      setMediaWarning(getMediaPermissionMessage(err));
    } finally {
      setIsTogglingMic(false);
    }
  };

  const handleToggleCamera = async () => {
    if (!localParticipant) return;
    setIsTogglingCamera(true);
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
      setMediaWarning(null);
    } catch (err) {
      setMediaWarning(getMediaPermissionMessage(err));
    } finally {
      setIsTogglingCamera(false);
    }
  };

  const handleSendMessage = async (content) => {
    setIsSendingChat(true);
    setChatError(null);
    try {
      // 1. Persist in MongoDB Atlas first
      const savedMessage = await chatService.sendMessage(meeting.roomId, content);
      mergeMessage(savedMessage);

      // 2. Broadcast over LiveKit data channel for real-time delivery
      if (localParticipant && connectionState === ConnectionState.Connected) {
        const encoder = new TextEncoder();
        const data = encoder.encode(
          JSON.stringify({ type: 'chat', message: savedMessage })
        );
        await localParticipant.publishData(data, {
          reliable: true,
          topic: CHAT_TOPIC,
        });
      }
      return true;
    } catch (err) {
      setChatError(getErrorMessage(err, 'Failed to send message.'));
      return false;
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(buildMeetingUrl(meeting.roomId));
      setCopiedLink(true);
      toast.success('Meeting link copied.');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Could not copy meeting link.');
    }
  };

  const handleLeaveClick = async () => {
    setIsLeaving(true);
    try {
      await onLeave();
    } finally {
      setIsLeaving(false);
    }
  };

  const handleConfirmEnd = async () => {
    setIsLeaving(true);
    try {
      await onEndMeeting();
    } finally {
      setIsLeaving(false);
      setShowEndConfirm(false);
    }
  };

  const localTrackRef = cameraTracks.find((t) => t.participant.isLocal);
  const remoteTrackRef = cameraTracks.find((t) => !t.participant.isLocal);
  const remoteParticipant = participants.find((p) => !p.isLocal);

  const connInfo =
    CONNECTION_LABELS[connectionState] || CONNECTION_LABELS[ConnectionState.Connecting];
  const ConnIcon = connInfo.icon;

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <RoomAudioRenderer />

      {/* Top Status Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
            GP
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-900">
              {meeting.title || 'GP-MEET Meeting'}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block font-mono">
              {meeting.roomId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${connInfo.classes}`}
          >
            <ConnIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{connInfo.label}</span>
          </span>

          <span
            title="Meeting duration"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-700"
          >
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            {formattedDuration}
          </span>

          <span
            title="Participants in room (max 2)"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            <Users className="h-3.5 w-3.5 text-slate-500" />
            {participants.length}/2
          </span>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyInvite}
            className="hidden md:inline-flex"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Media Warning Banner */}
      {mediaWarning && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 sm:px-6">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {mediaWarning}
          </span>
          <button
            type="button"
            onClick={() => setMediaWarning(null)}
            className="font-semibold underline hover:text-amber-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content: Video Stage + Optional Chat Drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex flex-1 flex-col items-center justify-center p-3 sm:p-5">
          {remoteParticipant ? (
            // Two-participant layout: remote primary, local picture-in-picture on desktop/mobile
            <div className="relative h-full w-full max-w-6xl">
              <VideoTile
                trackRef={remoteTrackRef}
                participantName={remoteParticipant.name || 'Guest'}
                isLocal={false}
                isMicMuted={!remoteParticipant.isMicrophoneEnabled}
                isCameraOff={!remoteParticipant.isCameraEnabled}
                variant="primary"
              />
              <div className="absolute bottom-4 right-4 z-10">
                <VideoTile
                  trackRef={localTrackRef}
                  participantName={currentUser.name}
                  isLocal
                  isMicMuted={!isMicrophoneEnabled}
                  isCameraOff={!isCameraEnabled}
                  variant="pip"
                />
              </div>
            </div>
          ) : (
            // Waiting for second participant: show local video clearly + invite card
            <div className="grid h-full w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2 min-h-[280px]">
                <VideoTile
                  trackRef={localTrackRef}
                  participantName={currentUser.name}
                  isLocal
                  isMicMuted={!isMicrophoneEnabled}
                  isCameraOff={!isCameraEnabled}
                  variant="primary"
                />
              </div>
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-soft">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Users className="h-6 w-6" />
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  Waiting for participant
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  Share this meeting link to invite one person to join your call.
                </p>
                <div className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700 truncate">
                  {buildMeetingUrl(meeting.roomId)}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyInvite}
                  className="mt-3 w-full"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Meeting Link
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right-side Chat Panel (full overlay on mobile, sidebar on lg+) */}
        {isChatOpen && (
          <div className="absolute inset-0 z-20 lg:static lg:inset-auto lg:h-full">
            <ChatPanel
              messages={messages}
              currentUserId={currentUser.id}
              isLoading={isLoadingChat}
              isSending={isSendingChat}
              error={chatError}
              onSendMessage={handleSendMessage}
              onClose={() => setIsChatOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <MeetingControls
        isMicEnabled={isMicrophoneEnabled}
        isCameraEnabled={isCameraEnabled}
        isChatOpen={isChatOpen}
        unreadCount={unreadCount}
        isHost={meeting.isHost}
        isTogglingMic={isTogglingMic}
        isTogglingCamera={isTogglingCamera}
        isLeaving={isLeaving}
        onToggleMic={handleToggleMic}
        onToggleCamera={handleToggleCamera}
        onToggleChat={() => setIsChatOpen((prev) => !prev)}
        onLeave={handleLeaveClick}
        onEndMeeting={() => setShowEndConfirm(true)}
      />

      <ConfirmModal
        isOpen={showEndConfirm}
        title="End meeting for everyone?"
        description="This will disconnect both participants and permanently mark the meeting as ended. Chat history will remain accessible from the dashboard."
        confirmLabel="End Meeting"
        isLoading={isLeaving}
        onConfirm={handleConfirmEnd}
        onCancel={() => setShowEndConfirm(false)}
      />
    </div>
  );
};
