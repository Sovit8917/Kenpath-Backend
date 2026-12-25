const { z } = require('zod');

const email = z
  .string({ error: 'Please enter your email.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Please enter a valid email.').max(255, 'Email is too long.'));

const password = z.string({ error: 'Please enter your password.' });

const registerSchema = z.object({
  name: z
    .string({ error: 'Please enter your name.' })
    .trim()
    .min(1, 'Please enter your name.')
    .max(100, 'Name must be at most 100 characters.'),
  email,
  password: password
    .min(8, 'Password must be at least 8 characters.')
    // bcrypt silently ignores everything after 72 bytes.
    .refine((v) => Buffer.byteLength(v) <= 72, 'Password is too long.'),
});

const loginSchema = z.object({
  email,
  password: password.min(1, 'Please enter your password.'),
});

module.exports = { registerSchema, loginSchema };
