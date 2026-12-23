import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Link2,
  MessageSquare,
  Plus,
  Radio,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { CreateMeetingModal } from '../components/CreateMeetingModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AppLayout } from '../layouts/AppLayout.jsx';
import { meetingService } from '../services/meetingService.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatDateTime } from '../utils/formatters.js';

const HOW_IT_WORKS = [
  {
    step: '1',
    icon: Video,
    title: 'Create a private room',
    description: 'Start a new meeting in one click and get a unique, shareable GP-MEET link.',
  },
  {
    step: '2',
    icon: Link2,
    title: 'Invite one participant',
    description: 'Send the URL to your guest. After signing in, they join straight from their browser.',
  },
  {
    step: '3',
    icon: MessageSquare,
    title: 'Talk & chat in real time',
    description:
      'Communicate over WebRTC audio/video powered by LiveKit Cloud with persistent meeting chat.',
  },
];

const HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Strictly 1-to-1 Rooms',
    text: 'Every room enforces a maximum of two authenticated participants for focused conversations.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by Default',
    text: 'HTTP-only JWT sessions and server-signed LiveKit tokens keep credentials off the client.',
  },
  {
    icon: MessageSquare,
    title: 'Saved Chat History',
    text: 'Real-time messages are persisted in MongoDB Atlas so you never lose important notes.',
  },
];

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createdMeeting, setCreatedMeeting] = useState(null);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await meetingService.listMeetings();
      setMeetings(list);
    } catch {
      // Keep dashboard overview visible even if stats fetch fails momentarily
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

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

  const firstName = user?.name?.split(' ')[0] || 'there';
  const totalCount = meetings.length;
  const activeCount = meetings.filter((m) => m.status !== 'ended').length;
  const endedCount = meetings.filter((m) => m.status === 'ended').length;
  const recentMeetings = meetings.slice(0, 3);

  return (
    <AppLayout>
      {/* Welcome / About GP-MEET Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              <Video className="h-3.5 w-3.5" />
              About GP-MEET
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              GP-MEET is a lightweight one-to-one video communication platform built for fast,
              private conversations. Create a meeting room, share a single link, and connect
              with real-time video, audio, and persistent text chat.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row md:flex-col">
            <Button size="lg" onClick={handleCreateMeeting} isLoading={isCreating}>
              <Plus className="h-4 w-4" />
              Create Meeting
            </Button>
            <Link to="/meetings">
              <Button variant="secondary" size="lg" className="w-full">
                View Meetings
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Lightweight Live Stats */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-soft">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Meetings</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {isLoading ? '—' : totalCount}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Video className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-soft">
          <div>
            <p className="text-xs font-medium text-slate-500">Active / Scheduled</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {isLoading ? '—' : activeCount}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Radio className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-soft">
          <div>
            <p className="text-xs font-medium text-slate-500">Completed Calls</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {isLoading ? '—' : endedCount}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mt-8">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">How GP-MEET works</h2>
          <p className="text-sm text-slate-500">
            Start a private video call in three straightforward steps.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
            <div
              key={step}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-soft"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold text-slate-400">Step {step}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Highlights + Recent Meetings */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft lg:col-span-3">
          <h2 className="text-base font-semibold text-slate-900">Built for reliability</h2>
          <p className="mt-1 text-sm text-slate-500">
            Key capabilities powering every GP-MEET conversation.
          </p>
          <div className="mt-5 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-brand-600">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Recent Meetings</h2>
            <Link
              to="/meetings"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 flex-1">
            {isLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">Loading...</p>
            ) : recentMeetings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-700">No meetings yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Click &ldquo;Create Meeting&rdquo; to start your first call.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentMeetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {meeting.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(meeting.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={meeting.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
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
