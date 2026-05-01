import { Request, Response, NextFunction, RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify, JWTPayload } from 'jose';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

export interface AuthClaims extends JWTPayload {
  oid?: string;
  preferred_username?: string;
  upn?: string;
  name?: string;
  email?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthClaims;
      user?: User;
    }
  }
}

const tenantId = process.env.AZURE_TENANT_ID ?? '';
const audience = process.env.AZURE_API_AUDIENCE ?? '';
const allowAnonymous = process.env.ALLOW_ANONYMOUS === 'true';

const jwksUri = tenantId
  ? `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`
  : '';
const jwks = jwksUri ? createRemoteJWKSet(new URL(jwksUri)) : null;

const issuers = tenantId
  ? [
      `https://login.microsoftonline.com/${tenantId}/v2.0`,
      `https://sts.windows.net/${tenantId}/`,
    ]
  : [];

export const requireAuth: RequestHandler = async (req: Request, res: Response, next: NextFunction) => {
  if (allowAnonymous) {
    req.auth = { oid: 'dev-user', name: 'Dev User', preferred_username: 'dev@local' };
    next();
    return;
  }

  if (!jwks || !audience || !tenantId) {
    res.status(500).json({ error: 'Auth not configured. Set AZURE_TENANT_ID and AZURE_API_AUDIENCE.' });
    return;
  }

  const header = req.headers.authorization ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }

  try {
    const { payload } = await jwtVerify(match[1], jwks, {
      audience,
      issuer: issuers,
    });
    req.auth = payload as AuthClaims;
    next();
  } catch (err: any) {
    res.status(401).json({ error: 'Invalid token', detail: err?.message });
  }
};

export const upsertCurrentUser = async (claims: AuthClaims): Promise<User> => {
  const repo = AppDataSource.getRepository(User);
  const oid = claims.oid ?? claims.sub ?? '';
  if (!oid) throw new Error('Token has no oid/sub claim');

  let user = await repo.findOne({ where: { entraObjectId: oid } });
  const fullName = claims.name ?? claims.preferred_username ?? claims.upn ?? 'Unknown';
  const email = claims.email ?? claims.preferred_username ?? claims.upn;

  if (!user) {
    user = repo.create({ entraObjectId: oid, fullName, email });
    user = await repo.save(user);
  } else if (user.fullName !== fullName || user.email !== email) {
    user.fullName = fullName;
    user.email = email;
    user = await repo.save(user);
  }
  return user;
};

export const attachCurrentUser: RequestHandler = async (req, _res, next) => {
  if (!req.auth) {
    next();
    return;
  }
  try {
    req.user = await upsertCurrentUser(req.auth);
    next();
  } catch (err) {
    next(err);
  }
};
