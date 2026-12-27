import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { UploadError } from '../utils/uploads';

// Ostatni middleware: zawsze zwraca JSON i nie ujawnia szczegółów błędów serwera.
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);

  if (err instanceof UploadError) {
    return res.status(400).json({ error: err.message });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Plik jest za duży.' : 'Nieprawidłowe przesłanie pliku.';
    return res.status(400).json({ error: message });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Nieprawidłowy format JSON.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Żądanie jest za duże.' });
  }

  console.error('Nieobsłużony błąd:', err);
  return res.status(500).json({ error: 'Wystąpił błąd serwera' });
};
