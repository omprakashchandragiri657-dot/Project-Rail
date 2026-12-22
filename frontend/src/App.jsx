import React from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import TrackTrain from './pages/customer/TrackTrain';
import BookTrain from './pages/customer/BookTrain';

/* ===== Home Page: TRIPSTER landing ===== */
function Home() {
  const navigate = useNavigate();

  return (
    <div className="tripster-app min-h-screen w-full relative overflow-hidden bg-[#0b1021] text-white font-sans selection:bg-amber-500 selection:text-black">
      {/* ===== Background: night sky / station platform ===== */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b1021] via-[#141823] to-[#1f2430]" />
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(2px 2px at 20px 30px, #eee, transparent), radial-gradient(2px 2px at 40px 70px, #ddd, transparent), radial-gradient(1px 1px at 90px 40px, #eee, transparent), radial-gradient(2px 2px at 160px 120px, #ddd, transparent), radial-gradient(1px 1px at 210px 200px, #eee, transparent), radial-gradient(2px 2px at 290px 80px, #ddd, transparent)' }} />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-[#1a1f2b] border-t border-[#2d3440]/60" />
        <div className="absolute bottom-24 left-0 right-0 h-0.5 bg-amber-500/30" />
      </div>

      {/* ===== Train background animation (two trains -> centre, then stop) ===== */}
      <div className="absolute inset-0 z-10 flex items-end justify-center pointer-events-none pb-24" aria-hidden="true">
        {/* Train entering from the LEFT, stops left of centre */}
        <div className="train-wrap train-left-wrap animate-train-enter-left">
          <div className="train">
            <div className="carriage carriage-rear">
              <div className="car-body"></div>
              <div className="wheel"></div>
              <div className="wheel"></div>
              <div className="window window-rear"></div>
              <div className="window window-rear"></div>
            </div>
            <div className="carriage carriage-mid">
              <div className="car-body"></div>
              <div className="wheel"></div>
              <div className="wheel"></div>
              <div className="window window-mid"></div>
              <div className="window window-mid"></div>
            </div>
            <div className="engine engine-facing-right">
              <div className="engine-body"></div>
              <div className="engine-nose"></div>
              <div className="engine-cabin"></div>
              <div className="engine-window"></div>
              <div className="smokestack"></div>
              <div className="headlight"></div>
              <div className="wheel wheel-front"></div>
              <div className="wheel wheel-rear"></div>
            </div>
          </div>
        </div>
        {/* Train entering from the RIGHT, stops right of centre */}
        <div className="train-wrap train-right-wrap animate-train-enter-right">
          <div className="train">
            <div className="engine engine-facing-left">
              <div className="engine-body"></div>
              <div className="engine-nose nose-left"></div>
              <div className="engine-cabin"></div>
              <div className="engine-window"></div>
              <div className="smokestack smokestack-left"></div>
              <div className="headlight headlight-left"></div>
              <div className="wheel wheel-front"></div>
              <div className="wheel wheel-rear"></div>
            </div>
            <div className="carriage carriage-mid">
              <div className="car-body"></div>
              <div className="wheel"></div>
              <div className="wheel"></div>
              <div className="window window-mid"></div>
              <div className="window window-mid"></div>
            </div>
            <div className="carriage carriage-rear">
              <div className="car-body"></div>
              <div className="wheel"></div>
              <div className="wheel"></div>
              <div className="window window-rear"></div>
              <div className="window window-rear"></div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== Centre content ===== */}
      <div className="relative z-20 flex flex-col items-center justify-center h-screen text-center px-6">
        <div className="inline-block px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold tracking-widest uppercase mb-8 backdrop-blur-sm shadow-[0_0_20px_rgba(245,158,11,0.25)]">
          TRIPSTER
        </div>
        <h1 className="text-5xl md:text-8xl font-black tracking-tighter mb-2 drop-shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
          TRIPSTER
        </h1>
        <p className="text-lg md:text-xl text-gray-300 mb-12 max-w-md leading-relaxed drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]">
          Book your seat, track your train — your journey starts here.
        </p>

        <div className="flex flex-col sm:flex-row gap-8 items-center">
          <button
            onClick={() => navigate('/track-train')}
            className="group relative px-12 py-5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xl tracking-wide rounded-full shadow-[0_0_30px_rgba(245,158,11,0.45)] transition-all duration-300 transform group-hover:scale-105 active:scale-95 border border-white/20 flex items-center gap-3"
          >
            <span>Track Train</span>
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>
          <button
            onClick={() => navigate('/book-train')}
            className="px-12 py-5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xl tracking-wide rounded-full shadow-[0_0_30px_rgba(37,99,235,0.45)] transition-all duration-300 transform hover:scale-105 active:scale-95 border border-white/20 flex items-center gap-3"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            <span>Book Train</span>
          </button>
        </div>

        <p className="mt-10 text-sm text-gray-500 tracking-wider uppercase">TRIPSTER &middot; Rail Reservation Portal</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <BookingProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/track-train" element={<TrackTrain />} />
            <Route path="/book-train" element={<BookTrain />} />
          </Routes>
        </BookingProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;