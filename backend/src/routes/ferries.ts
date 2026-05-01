import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Ferry } from '../entities/Ferry';
import { ShiftLocationValues } from '../entities/enums';

const router = Router();
const repo = () => AppDataSource.getRepository(Ferry);

const createSchema = z.object({
  name: z.string().min(1),
  isActive: z.boolean().optional(),
  location: z.enum(ShiftLocationValues as [string, ...string[]]).optional(),
});

const updateSchema = createSchema.partial();

router.get('/', async (_req, res, next) => {
  try {
    const ferries = await repo().find({ order: { name: 'ASC' } });
    res.json(ferries);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const ferry = await repo().findOne({ where: { id: req.params.id } });
    if (!ferry) { res.status(404).json({ error: 'Ferry not found' }); return; }
    res.json(ferry);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const ferry = repo().create({ ...data, isActive: data.isActive ?? true } as any);
    const saved = await repo().save(ferry);
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const existing = await repo().findOne({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Ferry not found' }); return; }
    Object.assign(existing, data);
    const saved = await repo().save(existing);
    res.json(saved);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await repo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
