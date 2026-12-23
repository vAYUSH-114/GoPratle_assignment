import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { LiveKitRoom } from '@livekit/components-react';
import '@livekit/components-styles';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { MeetingRoomStage } from '../components/MeetingRoomStage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorCode, getErrorMessage } from '../utils/errors.js';

export const MeetingRoomPage = () => {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const initialAudio = location.state?.initialAudio ?? true;
  const initialVideo = location.state?.initialVideo ?? true;

  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [endedNotice, setEndedNotice] = useState(false);

  const isLeavingRef = useRef(false);

  const connectToRoom = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setEndedNotice(false);
    try {
      const data = await meetingService.getLiveKitToken(roomId);
      setSession(data);
    } catch (err) {
      setError({
        code: getErrorCode(err),
        message: getErrorMessage(err, 'Could not connect to the meeting room.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    connectToRoom();
  }, [connectToRoom]);

  // Notify backend with keepalive on tab close or refresh
  useEffect(() => {
    const handlePageHide = () => {
      if (!isLeavingRef.current && session?.roomId) {
        meetingService.leaveMeetingKeepalive(session.roomId);
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [session?.roomId]);

  const handleLeave = useCallback(async () => {
    isLeavingRef.current = true;
    try {
      await meetingService.leaveMeeting(roomId);
    } catch {
      // Navigate away cleanly even if leave call fails
    }
    toast.info('You left the meeting.');
    navigate('/dashboard', { replace: true });
  }, [roomId, navigate, toast]);

  const handleEndMeeting = useCallback(async () => {
    isLeavingRef.current = true;
    try {
      await meetingService.endMeeting(roomId);
      toast.success('Meeting ended for everyone.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      isLeavingRef.current = false;
      toast.error(getErrorMessage(err, 'Could not end meeting.'));
    }
  }, [roomId, navigate, toast]);

  const handleMeetingEndedRemotely = useCallback(() => {
    isLeavingRef.current = true;
    setEndedNotice(true);
    setSession(null);
  }, []);

  if (endedNotice) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Meeting ended</h1>
          <p className="mt-2 text-sm text-slate-600">
            The host has ended this meeting. You can view your meeting history on the dashboard.
          </p>
          <div className="mt-6">
            <Link to="/dashboard">
              <Button>Back to Dashboard</Button>
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Connecting to meeting room..." />;
  }

  if (error || !session) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {error?.code === 'MEETING_CANCELLED'
              ? 'Meeting was cancelled'
              : error?.code === 'MEETING_ENDED'
                ? 'Meeting has ended'
                : error?.code === 'MEETING_FULL'
                  ? 'Meeting is full'
                  : error?.code === 'LIVEKIT_NOT_CONFIGURED'
                    ? 'Video service not configured'
                    : 'Unable to join meeting'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error?.message || 'An unexpected error occurred while connecting.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Button>
            </Link>
            {error?.code !== 'MEETING_ENDED' &&
              error?.code !== 'MEETING_CANCELLED' &&
              error?.code !== 'MEETING_NOT_FOUND' && (
              <Button onClick={connectToRoom}>
                <RefreshCw className="h-4 w-4" />
                Retry Connection
              </Button>
            )}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={session.url}
      token={session.token}
      connect
      audio={initialAudio}
      video={initialVideo}
      options={{
        adaptiveStream: true,
        dynacast: true,
        stopLocalTrackOnUnpublish: true,
      }}
      onError={(err) => {
        console.error('LiveKit room error:', err);
        setError({
          code: 'LIVEKIT_CONNECTION_ERROR',
          message:
            'Could not connect to LiveKit video servers. Please check your internet connection or LiveKit configuration and retry.',
        });
      }}
      onMediaDeviceFailure={(failure) => {
        toast.error(
          failure
            ? `Media device issue (${failure}). Please check browser camera/mic permissions.`
            : 'Camera or microphone access failed.'
        );
      }}
      className="h-screen w-full"
    >
      <MeetingRoomStage
        meeting={session.meeting}
        currentUser={user}
        onLeave={handleLeave}
        onEndMeeting={handleEndMeeting}
        onMeetingEndedRemotely={handleMeetingEndedRemotely}
      />
    </LiveKitRoom>
  );
};
