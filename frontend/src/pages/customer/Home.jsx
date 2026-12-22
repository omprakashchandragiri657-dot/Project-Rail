import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/Button';
import { Search, Train, Calendar, Ticket } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-violet-50 to-orange-50 font-sans text-gray-900 relative overflow-hidden">
      {/* Decorative gradient orbs */}
      <div className="fixed top-0 left-0 w-96 h-96 bg-blue-200/40 rounded-full blur-[120px] -translate-x-1/3 -translate-y-1/3" />
      <div className="fixed top-0 right-0 w-96 h-96 bg-violet-200/40 rounded-full blur-[120px] translate-x-1/3 -translate-y-1/3" />
      <div className="fixed bottom-0 left-1/2 w-96 h-96 bg-orange-200/40 rounded-full blur-[120px] translate-y-1/3 -translate-x-1/3" />

      {/* ===== 3D Train Background Tunnel ===== */}
      <div className="train-tunnel absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="tunnel-perspective">
          {/* Train from deep left back side */}
          <div className="train-wrap train-from-left">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Vande_Bharat_Express_at_New_Delhi_Railway_Station.jpg/800px-Vande_Bharat_Express_at_New_Delhi_Railway_Station.jpg"
              alt="Vande Bharat Express"
              className="train-img train-from-left-img"
              loading="lazy"
            />
          </div>

          {/* Train from deep right back side */}
          <div className="train-wrap train-from-right">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Vande_Bharat_Express_2.jpg/800px-Vande_Bharat_Express_2.jpg"
              alt="Vande Bharat Express"
              className="train-img train-from-right-img"
              loading="lazy"
            />
          </div>

          {/* Center vanishing point glow */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-100/30 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* ===== Center Content ===== */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen text-center px-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur-sm border border-white/50 text-blue-700 font-bold text-xs tracking-widest uppercase mb-8 shadow-lg">
          TRIPSTER
        </div>

        <h1 className="text-6xl md:text-8xl font-black mb-4 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-violet-600 to-orange-600 drop-shadow-lg">
          TRIPSTER
        </h1>

        <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl leading-relaxed">
          Book your seat, track your train — your journey starts here.
        </p>

        <div className="flex flex-col sm:flex-row gap-6 items-center justify-center">
          <Button
            variant="amber"
            size="lg"
            className="px-10 py-4 text-xl shadow-[0_0_40px_rgba(245,158,11,0.5)]"
            onClick={() => navigate('/track-train')}
          >
            <Search className="w-5 h-5 mr-2" /> Track Train
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="px-10 py-4 text-xl shadow-[0_0_40px_rgba(37,99,235,0.5)]"
            onClick={() => navigate(isAuthenticated ? '/book' : '/login')}
          >
            <Ticket className="w-5 h-5 mr-2" /> Book Train
          </Button>
        </div>

        {!isAuthenticated && (
          <p className="mt-8 text-sm text-gray-500 uppercase tracking-wider">
            New to TRIPSTER? <Link to="/register" className="text-blue-600 hover:text-blue-500 font-semibold">Create an account</Link>
          </p>
        )}
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-gray-400 text-xs uppercase tracking-widest">
        TRIPSTER &middot; Rail Reservation Portal
      </div>
    </div>
  );
}