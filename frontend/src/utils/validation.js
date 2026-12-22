import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Valid phone number is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['customer', 'admin']),
});

export const trainSearchSchema = z.object({
  fromStation: z.string().min(1, 'Boarding station is required'),
  toStation: z.string().min(1, 'Destination station is required'),
  journeyDate: z.string().min(1, 'Journey date is required'),
  class: z.string().min(1, 'Coach category is required'),
});

export const passengerSchema = z.object({
  fullName: z.string().min(2, 'Passenger name is required'),
  age: z.number().int().min(1, 'Valid age is required').max(120, 'Invalid age'),
  gender: z.enum(['male', 'female', 'other']),
  berthPreference: z.string().optional(),
});

export const bookingSchema = z.object({
  trainId: z.string().min(1, 'Train selection is required'),
  class: z.string().min(1, 'Coach category is required'),
  passengers: z.array(passengerSchema).min(1, 'At least one passenger is required'),
  journeyDate: z.string().min(1, 'Journey date is required'),
});

export const cancellationSchema = z.object({
  pnr: z.string().min(1, 'PNR is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type TrainSearchInput = z.infer<typeof trainSearchSchema>;
export type PassengerInput = z.infer<typeof passengerSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type CancellationInput = z.infer<typeof cancellationSchema>;
