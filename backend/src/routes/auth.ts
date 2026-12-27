import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt';
import { authLimiter } from '../middleware/rateLimit';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 8;
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

// Register
router.post('/register', authLimiter, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, email, password, name } = req.body;

    if (!isText(username) || !isText(email) || !isText(password)) {
      return res.status(400).json({ error: 'Wymagane pola: username, email, password' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Nieprawidłowy adres e-mail' });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({ error: `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków` });
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Użytkownik o takiej nazwie lub e-mailu już istnieje' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        name: isText(name) ? name : username,
        passwordHash,
        // Rejestracja zawsze tworzy skauta. Wyższą rolę nadaje administrator w panelu.
        role: 'SCOUT'
      }
    });

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role, name: user.name },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        name: user.name
      }
    });
  } catch (error) {
    console.error('Błąd rejestracji:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas rejestracji' });
  }
});

// Login
router.post('/login', authLimiter, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username, email, password } = req.body;
    const identifier = email || username;

    if (!isText(identifier) || !isText(password)) {
      return res.status(400).json({ error: 'Nazwa użytkownika/e-mail i hasło są wymagane' });
    }

    // Query user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier }
        ]
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'Nieprawidłowe dane logowania' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Nieprawidłowe dane logowania' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role, name: user.name },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        name: user.name
      }
    });
  } catch (error) {
    console.error('Błąd logowania:', error);
    res.status(500).json({ error: 'Wystąpił błąd podczas logowania' });
  }
});

// Get current user details
router.get('/me', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Nieprawomocny token' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      return res.status(404).json({ error: 'Użytkownik nie istnieje' });
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        name: user.name
      }
    });
  } catch (error) {
    console.error('Błąd pobierania danych użytkownika:', error);
    res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

// Get all users (Admin only)
router.get('/users', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Brak uprawnień. Tylko administrator może wyświetlać użytkowników.' });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json(users);
  } catch (error) {
    console.error('Błąd pobierania użytkowników:', error);
    res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

// Update user role (Admin only)
router.put('/users/:userId/role', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Brak uprawnień. Tylko administrator może zmieniać role.' });
    }

    const userId = parseInt(req.params.userId);
    const { role } = req.body;

    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Nieprawidłowe ID użytkownika' });
    }

    if (!role || !['ADMIN', 'HEAD_SCOUT', 'SCOUT'].includes(role)) {
      return res.status(400).json({ error: 'Nieprawidłowa rola' });
    }

    // Administrator nie może odebrać uprawnień samemu sobie (mógłby zostać bez administratora)
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'Nie możesz zmienić własnej roli' });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!targetUser) {
      return res.status(404).json({ error: 'Użytkownik nie istnieje' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Błąd aktualizacji roli:', error);
    res.status(500).json({ error: 'Wystąpił błąd serwera' });
  }
});

export default router;
