import { z } from 'zod';

/**
 * Roles allowed to self-register on the public Register page.
 * Admin and technician accounts are provisioned separately by administrators.
 */
export const SELF_REGISTER_ROLES = ['student', 'staff'];

const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .toLowerCase()
  .pipe(z.email('Please enter a valid email address'));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .min(2, 'Full name must be at least 2 characters'),
    email: emailField,
    role: z.enum(SELF_REGISTER_ROLES, {
      error: 'Please select whether you are a student or staff member',
    }),
    universityId: z
      .string()
      .trim()
      .max(50, 'Campus ID must be 50 characters or fewer')
      .optional()
      .or(z.literal('')),
    password: z
      .string()
      .min(1, 'Password is required')
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Compute password strength metadata for the Register page meter.
 * Kept separate from zod validation so UI hints don't alter form rules.
 *
 * @param {string} password
 * @returns {{ score: number, label: string, barColor: string, textColor: string }}
 */
export function getPasswordStrength(password = '') {
  if (!password) {
    return { score: 0, label: '', barColor: 'bg-slate-200', textColor: 'text-slate-500' };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score += 1;

  // Ensure a password shorter than 8 chars never displays as "Good" or "Strong"
  if (password.length < 8) {
    score = Math.min(score, 1);
  }

  const levels = {
    1: { label: 'Weak', barColor: 'bg-red-500', textColor: 'text-red-700' },
    2: { label: 'Fair', barColor: 'bg-amber-500', textColor: 'text-amber-700' },
    3: { label: 'Good', barColor: 'bg-blue-600', textColor: 'text-blue-700' },
    4: { label: 'Strong', barColor: 'bg-emerald-600', textColor: 'text-emerald-700' },
  };

  return { score, ...(levels[score] || levels[1]) };
}
