import fs from 'fs';
import path from 'path';

/** Błąd, którego treść można pokazać użytkownikowi (odpowiedź 400). */
export class UploadError extends Error {}

export const PHOTO_EXTENSIONS = ['.jpeg', '.jpg', '.png', '.webp'];
export const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.webm'];

export const hasExtension = (filename: string, allowed: string[]): boolean =>
  allowed.includes(path.extname(filename).toLowerCase());

/** Usuwa przesłany plik, gdy żądanie okazało się nieprawidłowe. */
export const discardUpload = (file?: Express.Multer.File): void => {
  if (file) fs.rm(file.path, { force: true }, () => undefined);
};
