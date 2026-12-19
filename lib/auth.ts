import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'satsang_session';

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('SESSION_SECRET is missing or too short in environment variables.');
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  dataScope: 'ALL' | 'ASSIGNED_AREA';
  assignedAreas: string[];
  permissions: string[];
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return {
      userId: Number(payload.userId),
      username: String(payload.username || ''),
      fullName: String(payload.fullName || ''),
      roleId: Number(payload.roleId),
      roleName: String(payload.roleName || ''),
      dataScope: payload.dataScope === 'ALL' ? 'ALL' : 'ASSIGNED_AREA',
      assignedAreas: Array.isArray(payload.assignedAreas)
        ? payload.assignedAreas.map(String)
        : [],
      permissions: Array.isArray(payload.permissions)
        ? payload.permissions.map(String)
        : [],
    };
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

// Alias so routes importing `getSession` work seamlessly
export const getSession = getCurrentSession;