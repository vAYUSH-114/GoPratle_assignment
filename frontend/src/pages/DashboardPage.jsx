import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Copy,
  Plus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { CreateMeetingModal } from '../components/CreateMeetingModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorMessage } from '../utils/errors.js';
import { buildMeetingUrl, formatDateTime } from '../utils/formatters.js';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const extractRoomId = (raw) => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/meeting\/([a-z0-9-]+)(?:\/|$|\?)/i);
  if (match) return match[1].toLowerCase();
  return trimmed.toLowerCase();
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createdMeeting, setCreatedMeeting] = useState(null);
  const [meetingToCancel, setMeetingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [joinInput, setJoinInput] = useState('');

  const loadMeetings = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await meetingService.listMeetings();
      setMeetings(list);
    } catch {
      // Leave sections readable if request fails briefly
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
      toast.success('Link copied.');
    } catch {
      toast.error('Could not copy link.');
    }
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const roomId = extractRoomId(joinInput);
    if (!roomId) return;
    navigate(`/meeting/${roomId}`);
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

  const firstName = user?.name?.split(' ')[0] || 'there';
  const liveMeetings = meetings.filter((m) => m.status === 'live');
  const scheduledMeetings = meetings.filter((m) => m.status === 'scheduled');
  const activeMeetings = [...liveMeetings, ...scheduledMeetings];
  const pastMeetings = meetings.filter(
    (m) => m.status === 'ended' || m.status === 'cancelled'
  );

  return (
    <AppLayout>
      {/* Top Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isLoading
              ? 'Loading your schedule...'
              : activeMeetings.length === 0
                ? 'No upcoming or live meetings right now.'
                : `${liveMeetings.length} live · ${scheduledMeetings.length} scheduled`}
          </p>
        </div>

        <Button size="md" onClick={handleCreateMeeting} isLoading={isCreating}>
          <Plus className="h-4 w-4" />
          New meeting
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Column: Active/Scheduled & Recent Past */}
        <div className="space-y-8 lg:col-span-2">
          {/* Active & Scheduled */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming &amp; live
              </h2>
              <Link
                to="/meetings"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                All meetings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {isLoading ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  Loading meetings...
                </div>
              ) : activeMeetings.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Video className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    No active meetings
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Create a room to get a link you can send to someone.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCreateMeeting}
                    isLoading={isCreating}
                    className="mt-4"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New meeting
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeMeetings.slice(0, 6).map((meeting) => (
                    <div
                      key={meeting.id}
                      className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-medium text-slate-900">
                            {meeting.title}
                          </span>
                          <StatusBadge status={meeting.status} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="font-mono text-slate-600">{meeting.roomId}</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDateTime(meeting.createdAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {meeting.activeParticipantCount}/{meeting.maxParticipants}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyLink(meeting.roomId)}
                          title="Copy meeting link"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </Button>
                        {meeting.status === 'scheduled' && meeting.isHost && (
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Recent Past Meetings */}
          {pastMeetings.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Recent past</h2>
                {pastMeetings.length > 4 && (
                  <Link
                    to="/meetings"
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    See all ({pastMeetings.length})
                  </Link>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="divide-y divide-slate-100">
                  {pastMeetings.slice(0, 4).map((meeting) => (
                    <div
                      key={meeting.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">
                          {meeting.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="font-mono">{meeting.roomId}</span>
                          {' · '}
                          {formatDateTime(meeting.endedAt || meeting.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={meeting.status} />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Side Column: Join by Code, Counts, Account */}
        <aside className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Join a meeting</h2>
            <p className="mt-1 text-xs text-slate-500">
              Paste a room code or invite link.
            </p>
            <form onSubmit={handleJoinByCode} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="abc-defg-hij or full URL"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={!joinInput.trim()}
              >
                Continue to room
              </Button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Overview</h2>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-500">Live now</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {isLoading ? '—' : liveMeetings.length}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-500">Scheduled</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {isLoading ? '—' : scheduledMeetings.length}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-500">Past</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {isLoading ? '—' : pastMeetings.length}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2">
                <dt className="text-slate-500">Total meetings</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {isLoading ? '—' : meetings.length}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Account</h2>
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-medium text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
            <Link
              to="/meetings"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Manage meeting history
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </aside>
      </div>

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
