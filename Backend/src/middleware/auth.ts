import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
    entityType: 'admin' | 'manager' | 'user';
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  console.log("Cookies received:", req.cookies); // Debug log
  const token = req.cookies?.token;

  if (!token) {
    console.log("No token in cookies"); // Debug log
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret', (err: jwt.VerifyErrors | null, decoded: object | string | undefined) => {
    if (err) {
      res.status(403).json({ message: 'Invalid or expired token' });
      return;
    }

    req.user = decoded as { userId: string; role: string; entityType: 'admin' | 'manager' | 'user' };
    next();
  });
};

export const authorizeRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.entityType)) {
      res.status(403).json({ message: 'Insufficient permissions' });
      return;
    }
    next();
  };
};
