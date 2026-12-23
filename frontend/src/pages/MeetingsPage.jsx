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
  X,
} from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { CreateMeetingModal } from '../components/CreateMeetingModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorMessage } from '../utils/errors.js';
import { buildMeetingUrl, formatDateTime } from '../utils/formatters.js';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'live', label: 'Live' },
  { key: 'past', label: 'Past' },
];

export const MeetingsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [meetings, setMeetings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const [createdMeeting, setCreatedMeeting] = useState(null);
  const [meetingToCancel, setMeetingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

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
      toast.success('Meeting created.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create meeting.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyLink = async (roomId) => {
    try {
      await navigator.clipboard.writeText(buildMeetingUrl(roomId));
      toast.success('Meeting link copied.');
    } catch {
      toast.error('Could not copy meeting link.');
    }
  };

  const handleConfirmCancel = async () => {
    if (!meetingToCancel) return;
    setIsCancelling(true);
    try {
      const updated = await meetingService.cancelMeeting(meetingToCancel.roomId);
      setMeetings((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      toast.success('Meeting cancelled.');
      setMeetingToCancel(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel meeting.'));
    } finally {
      setIsCancelling(false);
    }
  };

  const filteredMeetings = meetings.filter((meeting) => {
    if (filter === 'all') return true;
    if (filter === 'past') return meeting.status === 'ended' || meeting.status === 'cancelled';
    return meeting.status === filter;
  });

  return (
    <AppLayout>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Meetings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Copy invite links, join rooms, or cancel scheduled meetings.
          </p>
        </div>
        <Button size="md" onClick={handleCreateMeeting} isLoading={isCreating}>
          <Plus className="h-4 w-4" />
          New meeting
        </Button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-1">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === item.key
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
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
          ) : filteredMeetings.length === 0 ? (
            <EmptyState
              icon={Video}
              title={filter === 'all' ? 'No meetings yet' : `No ${filter} meetings`}
              description={
                filter === 'all'
                  ? 'Create a room to generate a shareable link.'
                  : 'Switch tabs or create a new meeting.'
              }
              action={
                filter === 'all' ? (
                  <Button onClick={handleCreateMeeting} isLoading={isCreating}>
                    <Plus className="h-4 w-4" />
                    New meeting
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                    Show all meetings
                  </Button>
                )
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredMeetings.map((meeting) => {
                const isJoinable =
                  meeting.status === 'scheduled' || meeting.status === 'live';
                const canCancel =
                  meeting.status === 'scheduled' && meeting.isHost;

                return (
                  <div
                    key={meeting.id}
                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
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

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {isJoinable && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleCopyLink(meeting.roomId)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy link
                          </Button>
                          {canCancel && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setMeetingToCancel(meeting)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => navigate(`/meeting/${meeting.roomId}`)}
                          >
                            Join
                          </Button>
                        </>
                      )}
                      {meeting.status === 'ended' && (
                        <span className="text-xs font-medium text-slate-400">Ended</span>
                      )}
                      {meeting.status === 'cancelled' && (
                        <span className="text-xs font-medium text-slate-400">Cancelled</span>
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

      <ConfirmModal
        isOpen={Boolean(meetingToCancel)}
        title="Cancel scheduled meeting?"
        description={`"${meetingToCancel?.title || 'This meeting'}" will be marked as cancelled and the invite link will no longer work.`}
        confirmLabel="Cancel Meeting"
        cancelLabel="Keep Meeting"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setMeetingToCancel(null)}
      />
    </AppLayout>
  );
};
