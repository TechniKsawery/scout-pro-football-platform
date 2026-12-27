import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { PHOTO_EXTENSIONS, UploadError, discardUpload, hasExtension } from '../utils/uploads';
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = 'uploads/photos/';
    // Ensure directory exists
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname).toLowerCase());
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB na zdjęcie
  fileFilter: (req, file, cb) => {
    if (hasExtension(file.originalname, PHOTO_EXTENSIONS) && /^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
      return cb(null, true);
    }
    cb(new UploadError('Tylko zdjęcia są dozwolone (jpeg, jpg, png, webp).'));
  }
});

// Ocena w skali 1-20; brak lub nieprawidłowa wartość -> wartość domyślna
const parseRating = (value: unknown, fallback: number): number => {
  const parsed = parseInt(String(value));
  return isNaN(parsed) ? fallback : Math.min(20, Math.max(1, parsed));
};

const isValidNumber = (value: unknown, min: number, max: number): boolean => {
  const parsed = parseInt(String(value));
  return !isNaN(parsed) && parsed >= min && parsed <= max;
};

// GET / - List players with filtering (matching Dashboard.tsx search & filter options)
router.get('/', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { minAge, maxAge, position, country, club, minPotential, search } = req.query;

    const whereClause: any = {};

    if (position) {
      whereClause.position = position as string;
    }
    if (country) {
      whereClause.nationality = { contains: country as string };
    }
    if (club) {
      whereClause.club = { contains: club as string };
    }
    if (minAge && !isNaN(parseInt(minAge as string))) {
      whereClause.age = { ...whereClause.age, gte: parseInt(minAge as string) };
    }
    if (maxAge && !isNaN(parseInt(maxAge as string))) {
      whereClause.age = { ...whereClause.age, lte: parseInt(maxAge as string) };
    }
    if (minPotential) {
      whereClause.reports = {
        some: {
          potential: minPotential as string
        }
      };
    }
    if (search) {
      const searchStr = search as string;
      whereClause.OR = [
        { firstName: { contains: searchStr } },
        { lastName: { contains: searchStr } },
        { club: { contains: searchStr } },
        { nationality: { contains: searchStr } }
      ];
    }

    const players = await prisma.player.findMany({
      where: whereClause,
      include: {
        reports: {
          orderBy: { createdAt: 'desc' },
          take: 1, // Only get the latest report
          select: {
            potential: true,
            recommendation: true
          }
        }
      },
      orderBy: { lastName: 'asc' }
    });

    res.json(players);
  } catch (error) {
    console.error('Błąd pobierania zawodników:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas pobierania zawodników' });
  }
});

// GET /:id - Single Player details
router.get('/:id', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playerId = parseInt(req.params.id);
    if (isNaN(playerId)) {
      return res.status(400).json({ error: 'Nieprawidłowy identyfikator zawodnika' });
    }

    const player = await prisma.player.findUnique({
      where: { id: playerId },
      include: {
        reports: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: { username: true, role: true, name: true }
            }
          }
        },
        videos: {
          orderBy: { createdAt: 'desc' }
        },
        watchlist: {
          where: { userId: req.user?.id }
        }
      }
    });

    if (!player) {
      return res.status(404).json({ error: 'Zawodnik nie został znaleziony' });
    }

    res.json(player);
  } catch (error) {
    console.error('Błąd pobierania zawodnika:', error);
    res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

// POST / - Create player
router.post('/', authenticateJWT, upload.single('photo'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      firstName,
      lastName,
      position,
      age,
      club,
      nationality,
      height,
      preferredFoot,
      technique,
      speed,
      physicality,
      creativity,
      mentality
    } = req.body;

    if (!firstName || !lastName || !position || !age || !club || !nationality || !height || !preferredFoot) {
      discardUpload(req.file);
      return res.status(400).json({ error: 'Wszystkie podstawowe pola profilu są wymagane.' });
    }

    if (!isValidNumber(age, 1, 100) || !isValidNumber(height, 50, 250)) {
      discardUpload(req.file);
      return res.status(400).json({ error: 'Wiek lub wzrost ma nieprawidłową wartość.' });
    }

    const photoUrl = req.file ? `/uploads/photos/${req.file.filename}` : null;

    const player = await prisma.player.create({
      data: {
        firstName,
        lastName,
        position,
        age: parseInt(age),
        club,
        nationality,
        height: parseInt(height),
        preferredFoot,
        photoUrl,
        technique: parseRating(technique, 10),
        speed: parseRating(speed, 10),
        physicality: parseRating(physicality, 10),
        creativity: parseRating(creativity, 10),
        mentality: parseRating(mentality, 10),
        creatorId: req.user!.id
      }
    });

    // Notify all Head Scouts and Admins about a new player
    const users = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'HEAD_SCOUT'] } }
    });

    for (const u of users) {
      await prisma.notification.create({
        data: {
          userId: u.id,
          playerId: player.id,
          message: `Dodano nowego zawodnika: ${player.firstName} ${player.lastName} (${player.position}) przez ${req.user!.username}`
        }
      });
    }

    res.status(201).json(player);
  } catch (error) {
    console.error('Błąd tworzenia zawodnika:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas dodawania zawodnika' });
  }
});

// PUT /:id - Edit player
router.put('/:id', authenticateJWT, authorizeRoles(['ADMIN', 'HEAD_SCOUT']), upload.single('photo'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playerId = parseInt(req.params.id);
    if (isNaN(playerId)) {
      discardUpload(req.file);
      return res.status(400).json({ error: 'Nieprawidłowy identyfikator' });
    }

    const existingPlayer = await prisma.player.findUnique({
      where: { id: playerId }
    });

    if (!existingPlayer) {
      discardUpload(req.file);
      return res.status(404).json({ error: 'Zawodnik nie istnieje' });
    }

    const {
      firstName,
      lastName,
      position,
      age,
      club,
      nationality,
      height,
      preferredFoot,
      technique,
      speed,
      physicality,
      creativity,
      mentality
    } = req.body;

    if ((age && !isValidNumber(age, 1, 100)) || (height && !isValidNumber(height, 50, 250))) {
      discardUpload(req.file);
      return res.status(400).json({ error: 'Wiek lub wzrost ma nieprawidłową wartość.' });
    }

    let photoUrl = existingPlayer.photoUrl;
    if (req.file) {
      if (existingPlayer.photoUrl) {
        const oldPath = path.join(process.cwd(), existingPlayer.photoUrl);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      photoUrl = `/uploads/photos/${req.file.filename}`;
    }

    const updatedPlayer = await prisma.player.update({
      where: { id: playerId },
      data: {
        firstName: firstName || existingPlayer.firstName,
        lastName: lastName || existingPlayer.lastName,
        position: position || existingPlayer.position,
        age: age ? parseInt(age) : existingPlayer.age,
        club: club || existingPlayer.club,
        nationality: nationality || existingPlayer.nationality,
        height: height ? parseInt(height) : existingPlayer.height,
        preferredFoot: preferredFoot || existingPlayer.preferredFoot,
        photoUrl,
        technique: parseRating(technique, existingPlayer.technique),
        speed: parseRating(speed, existingPlayer.speed),
        physicality: parseRating(physicality, existingPlayer.physicality),
        creativity: parseRating(creativity, existingPlayer.creativity),
        mentality: parseRating(mentality, existingPlayer.mentality)
      }
    });

    // Notify observers
    const watchers = await prisma.watchlist.findMany({
      where: { playerId: updatedPlayer.id }
    });

    for (const w of watchers) {
      await prisma.notification.create({
        data: {
          userId: w.userId,
          playerId: updatedPlayer.id,
          message: `Profil zawodnika ${updatedPlayer.firstName} ${updatedPlayer.lastName} na twojej liście obserwowanych został zaktualizowany.`
        }
      });
    }

    res.json(updatedPlayer);
  } catch (error) {
    console.error('Błąd aktualizacji zawodnika:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas aktualizacji zawodnika' });
  }
});

// DELETE /:id - Delete player
router.delete('/:id', authenticateJWT, authorizeRoles(['ADMIN', 'HEAD_SCOUT']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const playerId = parseInt(req.params.id);
    if (isNaN(playerId)) {
      return res.status(400).json({ error: 'Nieprawidłowy identyfikator' });
    }

    const existingPlayer = await prisma.player.findUnique({
      where: { id: playerId }
    });

    if (!existingPlayer) {
      return res.status(404).json({ error: 'Zawodnik nie istnieje' });
    }

    // Delete static files
    if (existingPlayer.photoUrl) {
      const photoPath = path.join(process.cwd(), existingPlayer.photoUrl);
      if (fs.existsSync(photoPath)) fs.unlinkSync(photoPath);
    }

    const videos = await prisma.video.findMany({ where: { playerId } });
    for (const video of videos) {
      const videoPath = path.join(process.cwd(), video.videoUrl);
      if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
    }

    await prisma.player.delete({
      where: { id: playerId }
    });

    res.json({ message: 'Zawodnik usunięty.' });
  } catch (error) {
    console.error('Błąd usuwania zawodnika:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas usuwania zawodnika' });
  }
});

export default router;
