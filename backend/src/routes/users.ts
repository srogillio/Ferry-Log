import { Router } from 'express';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const router = Router();

router.get('/me', (req, res) => {
  if (!req.user) { res.status(401).json({ error: 'No user context' }); return; }
  res.json({ id: req.user.id, name: req.user.fullName });
});

router.get('/', async (_req, res, next) => {
  try {
    const users = await AppDataSource.getRepository(User).find({ order: { fullName: 'ASC' } });
    res.json(users.map((u) => ({ id: u.id, name: u.fullName })));
  } catch (err) { next(err); }
});

export default router;
