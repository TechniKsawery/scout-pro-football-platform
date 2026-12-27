import { rateLimit } from 'express-rate-limit';

// Ochrona przed zgadywaniem haseł: 20 nieudanych prób na 15 minut z jednego adresu IP.
// Udane logowania i rejestracje nie są liczone.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Zbyt wiele nieudanych prób. Spróbuj ponownie za kilkanaście minut.' }
});
