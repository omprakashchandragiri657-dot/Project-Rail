import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import { Search, Ticket } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12 font-sans text-white sm:px-6">
      <img
        src="/home-train-background.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/45 via-blue-950/30 to-slate-950/55" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,rgba(15,23,42,0.3)_100%)]" />

      <main className="relative z-10 w-full max-w-4xl rounded-[2rem] border border-white/35 bg-white/15 p-7 text-center shadow-[0_32px_100px_rgba(2,6,23,0.45)] ring-1 ring-white/15 backdrop-blur-2xl sm:p-12 md:p-16">
        <div className="mx-auto mb-7 inline-flex items-center rounded-full border border-white/40 bg-white/15 px-5 py-2 text-xs font-bold uppercase tracking-[0.28em] text-white shadow-lg shadow-slate-950/10 backdrop-blur-xl">
          TRIPSTER
        </div>

        <h1 className="mb-5 text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_18px_rgba(15,23,42,0.5)] sm:text-7xl md:text-8xl">
          TRIPSTER
        </h1>

        <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-white/90 drop-shadow sm:text-xl">
          Book your seat, track your train — your journey starts here.
        </p>

        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
          <Button
            variant="amber"
            size="lg"
            className="w-full border border-white/35 px-8 py-4 text-lg shadow-[0_12px_36px_rgba(245,158,11,0.35)] backdrop-blur-xl transition hover:-translate-y-0.5 sm:w-auto sm:text-xl"
            onClick={() => navigate('/track-train')}
          >
            <Search className="mr-2 h-5 w-5" /> Track Train
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="w-full border border-white/35 px-8 py-4 text-lg shadow-[0_12px_36px_rgba(37,99,235,0.4)] backdrop-blur-xl transition hover:-translate-y-0.5 sm:w-auto sm:text-xl"
            onClick={() => navigate(isAuthenticated ? '/book' : '/login')}
          >
            <Ticket className="mr-2 h-5 w-5" /> Book Train
          </Button>
        </div>

        {!isAuthenticated && (
          <p className="mt-8 text-sm tracking-wide text-white/80">
            New to TRIPSTER?{' '}
            <Link to="/register" className="font-semibold text-white underline decoration-white/60 underline-offset-4 hover:text-blue-100">
              Create an account
            </Link>
          </p>
        )}
      </main>

      <div className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/25 bg-slate-950/25 px-4 py-2 text-center text-[10px] uppercase tracking-[0.22em] text-white/75 backdrop-blur-xl sm:bottom-7 sm:text-xs">
        TRIPSTER &middot; Rail Reservation Portal
      </div>
    </div>
  );
}