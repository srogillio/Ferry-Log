import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { FerryShiftNote } from '../entities/FerryShiftNote';
import { ShiftNoteTypeValues } from '../entities/enums';

const router = Router();
const repo = () => AppDataSource.getRepository(FerryShiftNote);

const noteSchema = z.object({
  noteId: z.string(),
  note: z.string(),
  noteType: z.enum(ShiftNoteTypeValues as [string, ...string[]]),
  shiftId: z.string().uuid(),
  ferryId: z.string().uuid(),
});

router.post('/', async (req, res, next) => {
  try {
    const data = noteSchema.parse(req.body);
    const created = repo().create(data as any);
    const saved = await repo().save(created);
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await repo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
