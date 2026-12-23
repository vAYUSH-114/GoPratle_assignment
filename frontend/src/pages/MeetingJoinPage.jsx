import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Mic,
  MicOff,
  RefreshCw,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useMediaDevices } from '../hooks/useMediaDevices.js';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorCode, getErrorMessage } from '../utils/errors.js';
import { getInitials } from '../utils/formatters.js';

export const MeetingJoinPage = () => {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const videoRef = useRef(null);
  const {
    stream,
    isAudioEnabled,
    isVideoEnabled,
    hasAudioTrack,
    hasVideoTrack,
    isLoading: isMediaLoading,
    error: mediaError,
    toggleAudio,
    toggleVideo,
    retry: retryMedia,
    stopTracks,
  } = useMediaDevices();

  const [meeting, setMeeting] = useState(null);
  const [isLoadingMeeting, setIsLoadingMeeting] = useState(true);
  const [meetingError, setMeetingError] = useState(null);
  const [isJoining, setIsJoining] = useState(false);

  const fetchMeeting = useCallback(async () => {
    setIsLoadingMeeting(true);
    setMeetingError(null);
    try {
      const data = await meetingService.getMeeting(roomId);
      setMeeting(data);
    } catch (err) {
      setMeetingError({
        code: getErrorCode(err),
        message: getErrorMessage(err, 'Could not load meeting details.'),
      });
    } finally {
      setIsLoadingMeeting(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchMeeting();
  }, [fetchMeeting]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream, isVideoEnabled]);

  const handleJoinMeeting = async () => {
    setIsJoining(true);
    try {
      const joinedMeeting = await meetingService.joinMeeting(roomId);
      stopTracks();
      navigate(`/meeting/${joinedMeeting.roomId}/room`, {
        state: {
          initialAudio: isAudioEnabled && hasAudioTrack,
          initialVideo: isVideoEnabled && hasVideoTrack,
        },
      });
    } catch (err) {
      const code = getErrorCode(err);
      const message = getErrorMessage(err, 'Could not join the meeting.');
      if (code === 'MEETING_ENDED' || code === 'MEETING_CANCELLED' || code === 'MEETING_FULL') {
        fetchMeeting();
      }
      toast.error(message);
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoadingMeeting) {
    return (
      <AppLayout>
        <LoadingSpinner label="Checking meeting details..." />
      </AppLayout>
    );
  }

  if (meetingError) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {meetingError.code === 'MEETING_NOT_FOUND'
              ? 'Meeting not found'
              : meetingError.code === 'INVALID_ROOM_ID'
                ? 'Invalid meeting link'
                : 'Unable to load meeting'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{meetingError.message}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <Button onClick={fetchMeeting}>
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const isEnded = meeting.status === 'ended';
  const isCancelled = meeting.status === 'cancelled';
  const isFull = meeting.isFull;

  return (
    <AppLayout>
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Camera Preview */}
        <div className="lg:col-span-3">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-soft">
            {isMediaLoading ? (
              <div className="flex h-full items-center justify-center">
                <LoadingSpinner label="Requesting camera and microphone..." />
              </div>
            ) : stream && hasVideoTrack && isVideoEnabled ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-50 to-slate-100 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-2xl font-semibold text-white shadow-sm">
                  {getInitials(user?.name)}
                </div>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
                  <VideoOff className="h-4 w-4" />
                  {hasVideoTrack ? 'Camera is off' : 'Camera unavailable'}
                </p>
              </div>
            )}

            {/* Preview Controls */}
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3">
              <button
                type="button"
                onClick={toggleAudio}
                disabled={!hasAudioTrack || isMediaLoading}
                aria-label={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition-colors disabled:opacity-50 ${
                  isAudioEnabled && hasAudioTrack
                    ? 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    : 'border-red-200 bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {isAudioEnabled && hasAudioTrack ? (
                  <Mic className="h-5 w-5" />
                ) : (
                  <MicOff className="h-5 w-5" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleVideo}
                disabled={!hasVideoTrack || isMediaLoading}
                aria-label={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition-colors disabled:opacity-50 ${
                  isVideoEnabled && hasVideoTrack
                    ? 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    : 'border-red-200 bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {isVideoEnabled && hasVideoTrack ? (
                  <Video className="h-5 w-5" />
                ) : (
                  <VideoOff className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {mediaError && (
            <div className="mt-3 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="inline-flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {mediaError}
              </span>
              <Button variant="secondary" size="sm" onClick={retryMedia} className="shrink-0">
                Retry Access
              </Button>
            </div>
          )}
        </div>

        {/* Meeting Info & Join Card */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <div className="mb-4 flex items-center justify-between gap-2">
              <StatusBadge status={meeting.status} />
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Users className="h-3.5 w-3.5" />
                {meeting.activeParticipantCount}/{meeting.maxParticipants} in room
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900">{meeting.title}</h1>
            <p className="mt-1 font-mono text-xs text-slate-500">Room ID: {meeting.roomId}</p>

            <div className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Joining as</span>
                <span className="font-medium text-slate-900">{user?.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Host</span>
                <span className="font-medium text-slate-900">
                  {meeting.host?.name || 'Host'}
                  {meeting.isHost ? ' (You)' : ''}
                </span>
              </div>
            </div>

            {isEnded || isCancelled ? (
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-700">
                  {isCancelled
                    ? 'This meeting has been cancelled by the host.'
                    : 'This meeting has already ended.'}
                </p>
                <Link to="/dashboard" className="mt-3 inline-block">
                  <Button variant="secondary" size="sm">
                    Return to Dashboard
                  </Button>
                </Link>
              </div>
            ) : isFull ? (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                <p className="text-sm font-medium text-amber-800">
                  This room is full (maximum 2 participants).
                </p>
                <Button variant="secondary" size="sm" onClick={fetchMeeting} className="mt-3">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Check Again
                </Button>
              </div>
            ) : (
              <Button
                size="lg"
                className="mt-6 w-full"
                onClick={handleJoinMeeting}
                isLoading={isJoining}
              >
                <Video className="h-4 w-4" />
                Join Meeting
              </Button>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
