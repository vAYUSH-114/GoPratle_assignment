import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Link2, Video, X } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import { buildMeetingUrl } from '../utils/formatters.js';
import { Button } from './Button.jsx';

export const CreateMeetingModal = ({ meeting, isOpen, onClose, onJoinNow }) => {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  if (!isOpen || !meeting) return null;

  const meetingUrl = buildMeetingUrl(meeting.roomId);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(meetingUrl);
      setCopied(true);
      toast.success('Meeting link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy automatically. Please select and copy the link.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-meeting-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h2 id="create-meeting-modal-title" className="text-lg font-semibold text-slate-900">
                Your meeting is ready
              </h2>
              <p className="text-sm text-slate-500">
                Share this link with one participant to start your call.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Invitation Link
            </span>
            <span className="font-mono text-slate-600">Room: {meeting.roomId}</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={meetingUrl}
              onFocus={(e) => e.target.select()}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-500 focus:outline-none"
            />
            <Button variant="secondary" onClick={handleCopy} className="shrink-0">
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Link
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
          <Button onClick={() => onJoinNow(meeting.roomId)}>
            Join Now
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
