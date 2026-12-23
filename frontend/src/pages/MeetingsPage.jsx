import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Copy,
  Plus,
  RefreshCw,
  Users,
  Video,
} from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { CreateMeetingModal } from '../components/CreateMeetingModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorMessage } from '../utils/errors.js';
import { buildMeetingUrl, formatDateTime } from '../utils/formatters.js';

export const MeetingsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const [createdMeeting, setCreatedMeeting] = useState(null);

  const loadMeetings = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const list = await meetingService.listMeetings();
      setMeetings(list);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your meetings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const handleCreateMeeting = async () => {
    setIsCreating(true);
    try {
      const meeting = await meetingService.createMeeting();
      setMeetings((prev) => [meeting, ...prev]);
      setCreatedMeeting(meeting);
      toast.success('Meeting created! Share the link to invite someone.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create meeting.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyLink = async (roomId) => {
    try {
      await navigator.clipboard.writeText(buildMeetingUrl(roomId));
      toast.success('Meeting link copied to clipboard.');
    } catch {
      toast.error('Could not copy meeting link.');
    }
  };

  return (
    <AppLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Meetings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage meeting links, rejoin active calls, or review past GP-MEET sessions.
          </p>
        </div>
        <Button size="lg" onClick={handleCreateMeeting} isLoading={isCreating}>
          <Plus className="h-4 w-4" />
          Create Meeting
        </Button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Meeting History</h2>
            {!isLoading && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {meetings.length}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadMeetings}
            disabled={isLoading}
            title="Refresh meetings"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>

        <div className="p-5">
          {isLoading ? (
            <LoadingSpinner label="Loading your meetings..." />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/70 px-6 py-10 text-center">
              <AlertCircle className="mb-2 h-6 w-6 text-red-600" />
              <p className="text-sm font-medium text-red-800">{error}</p>
              <Button variant="secondary" size="sm" onClick={loadMeetings} className="mt-4">
                Try Again
              </Button>
            </div>
          ) : meetings.length === 0 ? (
            <EmptyState
              icon={Video}
              title="No meetings yet"
              description="Create your first meeting room and share the link to start a one-to-one video call."
              action={
                <Button onClick={handleCreateMeeting} isLoading={isCreating}>
                  <Plus className="h-4 w-4" />
                  Create Meeting
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {meetings.map((meeting) => {
                const isJoinable = meeting.status !== 'ended';
                return (
                  <div
                    key={meeting.id}
                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="truncate text-sm font-semibold text-slate-900">
                          {meeting.title}
                        </h3>
                        <StatusBadge status={meeting.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono text-slate-600">{meeting.roomId}</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTime(meeting.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {meeting.activeParticipantCount}/{meeting.maxParticipants} active
                        </span>
                        {meeting.isHost && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            Host
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isJoinable && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleCopyLink(meeting.roomId)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => navigate(`/meeting/${meeting.roomId}`)}
                          >
                            Join Meeting
                          </Button>
                        </>
                      )}
                      {!isJoinable && (
                        <span className="text-xs font-medium text-slate-400">Call ended</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <CreateMeetingModal
        meeting={createdMeeting}
        isOpen={Boolean(createdMeeting)}
        onClose={() => setCreatedMeeting(null)}
        onJoinNow={(roomId) => {
          setCreatedMeeting(null);
          navigate(`/meeting/${roomId}`);
        }}
      />
    </AppLayout>
  );
};
