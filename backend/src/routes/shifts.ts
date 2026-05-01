import { Router } from 'express';
import { Between, FindOptionsWhere, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { FerryShift } from '../entities/FerryShift';
import { FerryPersonShift } from '../entities/FerryPersonShift';
import { FerryShiftNote } from '../entities/FerryShiftNote';
import {
  ShiftLocationValues,
  ShiftStatusValues,
  ShiftRoleValues,
  ShiftNoteTypeValues,
} from '../entities/enums';

const router = Router();
const shiftRepo = () => AppDataSource.getRepository(FerryShift);
const personRepo = () => AppDataSource.getRepository(FerryPersonShift);
const noteRepo = () => AppDataSource.getRepository(FerryShiftNote);

const shiftSchema = z.object({
  shiftDate: z.string(),
  shiftStartTime: z.string(),
  shiftEndTime: z.string(),
  location: z.enum(ShiftLocationValues as [string, ...string[]]),
  ferryId: z.string().uuid(),
  supervisorId: z.string().uuid(),
  status: z.enum(ShiftStatusValues as [string, ...string[]]),
  notes: z.string().optional().nullable(),
});

const buildFilter = (query: any): FindOptionsWhere<FerryShift> => {
  const where: FindOptionsWhere<FerryShift> = {};
  if (query.ferryId) where.ferryId = String(query.ferryId);
  if (query.location && ShiftLocationValues.includes(query.location)) where.location = query.location;
  if (query.status && ShiftStatusValues.includes(query.status)) where.status = query.status;
  if (query.supervisorId) where.supervisorId = String(query.supervisorId);
  if (query.startDate && query.endDate) {
    where.shiftDate = Between(query.startDate, query.endDate) as any;
  } else if (query.startDate) {
    where.shiftDate = MoreThanOrEqual(query.startDate) as any;
  } else if (query.endDate) {
    where.shiftDate = LessThanOrEqual(query.endDate) as any;
  }
  return where;
};

router.get('/', async (req, res, next) => {
  try {
    const shifts = await shiftRepo().find({
      where: buildFilter(req.query),
      order: { shiftDate: 'DESC' },
    });
    res.json(shifts);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const shift = await shiftRepo().findOne({ where: { id: req.params.id } });
    if (!shift) { res.status(404).json({ error: 'Shift not found' }); return; }
    res.json(shift);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = shiftSchema.parse(req.body);
    const shift = shiftRepo().create(data as any);
    const saved = await shiftRepo().save(shift);
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = shiftSchema.partial().parse(req.body);
    const existing = await shiftRepo().findOne({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Shift not found' }); return; }
    Object.assign(existing, data);
    const saved = await shiftRepo().save(existing);
    res.json(saved);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await shiftRepo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

router.get('/:id/persons', async (req, res, next) => {
  try {
    const persons = await personRepo().find({
      where: { shiftId: req.params.id },
      order: { createdAt: 'ASC' },
    });
    res.json(persons.map((p) => ({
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
    })));
  } catch (err) { next(err); }
});

router.get('/:id/notes', async (req, res, next) => {
  try {
    const notes = await noteRepo().find({
      where: { shiftId: req.params.id },
      order: { createdAt: 'DESC' },
    });
    res.json(notes);
  } catch (err) { next(err); }
});

export const shiftPersonSchema = z.object({
  shiftId: z.string().uuid(),
  personId: z.string().uuid(),
  role: z.enum(ShiftRoleValues as [string, ...string[]]),
  notes: z.string().optional().nullable(),
  actualStart: z.string().optional().nullable(),
  actualEnd: z.string().optional().nullable(),
});

export const shiftNoteSchema = z.object({
  noteId: z.string(),
  note: z.string(),
  noteType: z.enum(ShiftNoteTypeValues as [string, ...string[]]),
  shiftId: z.string().uuid(),
  ferryId: z.string().uuid(),
});

export default router;
