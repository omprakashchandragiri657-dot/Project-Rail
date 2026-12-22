import React from 'react';
import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-violet-50 to-orange-50 px-4">
      <div className="max-w-md w-full">
        <Outlet />
      </div>
    </div>
  );
}