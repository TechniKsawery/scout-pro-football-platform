import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { UploadError, VIDEO_EXTENSIONS, discardUpload, hasExtension } from '../utils/uploads';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

// Ensure uploads folder exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer config for video upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    // Typ MIME zależy od systemu (np. .mov to video/quicktime, .mkv to video/x-matroska),
    // więc wymagamy ogólnie video/* i dokładnego rozszerzenia.
    if (file.mimetype.startsWith('video/') && hasExtension(file.originalname, VIDEO_EXTENSIONS)) {
      return cb(null, true);
    }
    cb(new UploadError('Dozwolone są tylko pliki wideo (mp4, mov, avi, mkv, webm).'));
  },
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit for videos
});

// Upload a video for a player
router.post('/upload', authenticateJWT as any, upload.single('video'), async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { playerId, title } = req.body;

    if (!playerId || !title) {
      discardUpload(req.file);
      return res.status(400).json({ error: 'Player ID and Video Title are required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const playerIdNumber = parseInt(playerId);
    const player = isNaN(playerIdNumber)
      ? null
      : await prisma.player.findUnique({ where: { id: playerIdNumber } });

    if (!player) {
      discardUpload(req.file);
      return res.status(404).json({ error: 'Player not found' });
    }

    const videoUrl = `/uploads/${req.file.filename}`;

    const video = await prisma.video.create({
      data: {
        playerId: parseInt(playerId),
        title,
        videoUrl,
        uploadedById: req.user.id
      }
    });

    // Notify watchers
    try {
      const watchers = await prisma.watchlist.findMany({
        where: { playerId: parseInt(playerId) }
      });
      const notifications = watchers.map(w => ({
        userId: w.userId,
        playerId: parseInt(playerId),
        message: `New video highlight "${title}" has been uploaded for ${player.firstName} ${player.lastName}.`
      }));
      if (notifications.length > 0) {
        await prisma.notification.createMany({
          data: notifications
        });
      }
    } catch (e) {
      console.error(e);
    }

    return res.status(201).json(video);
  } catch (error) {
    console.error('Błąd serwera:', error);
    return res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

// Get videos for a player
router.get('/player/:playerId', authenticateJWT as any, async (req, res) => {
  try {
    const videos = await prisma.video.findMany({
      where: { playerId: parseInt(req.params.playerId) },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(videos);
  } catch (error) {
    console.error('Błąd serwera:', error);
    return res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

export default router;
