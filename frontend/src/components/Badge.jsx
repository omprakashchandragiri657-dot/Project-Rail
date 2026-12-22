import React from 'react';
import { cn } from '../utils/cn';

const variants = {
  confirmed: 'bg-green-100 text-green-700 border border-green-200',
  rac: 'bg-amber-100 text-amber-700 border border-amber-200',
  waitlist: 'bg-blue-100 text-blue-700 border border-blue-200',
  cancelled: 'bg-red-100 text-red-700 border border-red-200',
  available: 'bg-green-100 text-green-700',
  booked: 'bg-red-100 text-red-700',
  partial: 'bg-blue-100 text-blue-700',
};

export default function Badge({ variant = 'available', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}