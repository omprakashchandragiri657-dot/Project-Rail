import React from 'react';
import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-violet-50 to-orange-50 px-4 py-8">
      <div className="w-full max-w-5xl">
        <Outlet />
      </div>
    </div>
  );
}