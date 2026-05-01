import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { FerryPersonShift } from '../entities/FerryPersonShift';
import { ShiftRoleValues } from '../entities/enums';

const router = Router();
const repo = () => AppDataSource.getRepository(FerryPersonShift);

const createSchema = z.object({
  shiftId: z.string().uuid(),
  personId: z.string().uuid(),
  role: z.enum(ShiftRoleValues as [string, ...string[]]),
  notes: z.string().optional().nullable(),
  actualStart: z.string().optional().nullable(),
  actualEnd: z.string().optional().nullable(),
});

const updateSchema = z.object({
  actualStart: z.string().optional().nullable(),
  actualEnd: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const created = repo().create(data as any);
    const saved = await repo().save(created);
    const reloaded = await repo().findOne({ where: { id: (saved as any).id } });
    const p = reloaded!;
    res.status(201).json({
      id: p.id,
      shiftId: p.shiftId,
      personId: p.personId,
      personName: p.person?.name,
      personJobTitle: p.person?.jobTitle ?? '',
      role: p.role,
      notes: p.notes ?? '',
      actualStart: p.actualStart ?? undefined,
      actualEnd: p.actualEnd ?? undefined,
      abs: p.person?.abs ?? false,
      createdAt: p.createdAt,
    });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const existing = await repo().findOne({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Person shift not found' }); return; }
    Object.assign(existing, data);
    await repo().save(existing);
    res.status(204).send();
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await repo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
