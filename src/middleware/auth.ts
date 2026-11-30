import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const BOOTSTRAP_ADMIN_EMAIL = 'mugeshkumarp2008@gmail.com';

export interface AuthUserRecord {
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: string;
  verified: boolean;
  district: string;
  state: string;
  farmSizeAcres: number;
  preferredLanguage: string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  userRecord?: AuthUserRecord;
}

export async function getOrCreateUser(decoded: DecodedIdToken): Promise<AuthUserRecord> {
  const email = decoded.email || '';
  const defaultName = decoded.name || email.split('@')[0] || 'Farmer Member';
  const isBootstrapAdmin = email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid))
      .limit(1);

    if (existing.length > 0) {
      const row = existing[0];
      if (isBootstrapAdmin && row.role !== 'admin' && !row.verified) {
        const updated = await db
          .update(users)
          .set({ role: 'admin', verified: true })
          .where(eq(users.uid, decoded.uid))
          .returning();
        return updated[0];
      }
      return row;
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        name: defaultName,
        role: isBootstrapAdmin ? 'admin' : 'farmer',
        verified: isBootstrapAdmin,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user lookup/upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    req.userRecord = await getOrCreateUser(decodedToken);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.userRecord || req.userRecord.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  next();
};
