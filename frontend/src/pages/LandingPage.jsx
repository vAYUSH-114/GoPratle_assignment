import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Link2, ShieldCheck, Video } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: Video,
    title: 'Clear One-to-One Video',
    description:
      'Low-latency audio and video powered by LiveKit Cloud WebRTC infrastructure. Designed specifically for focused two-person conversations.',
  },
  {
    icon: Link2,
    title: 'Instant Shareable Links',
    description:
      'Create a room in one click and share a unique URL. Your guest joins smoothly right from their browser after signing in.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Persistent',
    description:
      'Rooms are strictly capped at two authenticated participants with HTTP-only JWT sessions and saved meeting chat history.',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-100 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-24">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              <Video className="h-3.5 w-3.5" />
              Focused one-to-one video communication
            </div>
            <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Simple, reliable video meetings for two people.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              GP-MEET makes it effortless to host private one-to-one video calls with real-time
              chat, instant meeting links, and no unnecessary clutter.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <Button size="lg">
                  {isAuthenticated ? 'Go to Dashboard' : 'Start a Meeting'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="bg-slate-50/70 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Everything you need for a great conversation
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Built for speed, clarity, and reliability across desktop and mobile browsers.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
          <p className="font-medium text-slate-700">GP-MEET</p>
          <p>&copy; {new Date().getFullYear()} GP-MEET. One-to-one video meetings.</p>
        </div>
      </footer>
    </div>
  );
};
