import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { getJwtSecret } from '../config/jwt';

const prisma = new PrismaClient();


export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
}

export const authenticateJWT = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // "Bearer <TOKEN>"

    jwt.verify(token, getJwtSecret(), async (err, decoded) => {
      if (err) {
        return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
      }

      // Rolę bierzemy z bazy, nie z tokenu: token żyje 7 dni, a zmiana roli
      // (lub usunięcie konta) musi zadziałać od razu.
      try {
        const user = await prisma.user.findUnique({
          where: { id: (decoded as { id: number }).id },
          select: { id: true, username: true, email: true, role: true }
        });
        if (!user) {
          return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
        }
        req.user = user;
        next();
      } catch (dbError) {
        next(dbError);
      }
    });
  } else {
    res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }

    next();
  };
};

export const authorizeRoles = requireRole;

