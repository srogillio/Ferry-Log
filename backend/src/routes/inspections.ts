import { Router } from 'express';
import { Between, FindOptionsWhere, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { FerryInspection } from '../entities/FerryInspection';

const router = Router();
const repo = () => AppDataSource.getRepository(FerryInspection);

const inspectionSchema = z.object({
  ferryId: z.string().uuid(),
  shiftId: z.string().uuid().optional().nullable(),
  inspectionDate: z.string(),
  cleanliness: z.boolean().default(false),
  fireLifeEquip: z.boolean().default(false),
  navigationLights: z.boolean().default(false),
  steering: z.boolean().default(false),
  generalAlarm: z.boolean().default(false),
  shipWhistle: z.boolean().default(false),
  radios: z.boolean().default(false),
  radars: z.boolean().default(false),
  vesselServiced: z.boolean().default(false),
  sewagePumped: z.boolean().default(false),
  waterToppedOff: z.boolean().default(false),
  fuelReceived: z.number().default(0),
  notes: z.string().optional().nullable(),
});

const buildFilter = (query: any): FindOptionsWhere<FerryInspection> => {
  const where: FindOptionsWhere<FerryInspection> = {};
  if (query.ferryId) where.ferryId = String(query.ferryId);
  if (query.startDate && query.endDate) {
    where.inspectionDate = Between(new Date(query.startDate), new Date(query.endDate)) as any;
  } else if (query.startDate) {
    where.inspectionDate = MoreThanOrEqual(new Date(query.startDate)) as any;
  } else if (query.endDate) {
    where.inspectionDate = LessThanOrEqual(new Date(query.endDate)) as any;
  }
  return where;
};

router.get('/', async (req, res, next) => {
  try {
    const inspections = await repo().find({
      where: buildFilter(req.query),
      order: { inspectionDate: 'DESC' },
    });
    res.json(inspections);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = inspectionSchema.parse(req.body);
    if (!req.user) { res.status(401).json({ error: 'No user context' }); return; }
    const inspection = repo().create({
      ...data,
      inspectionDate: new Date(data.inspectionDate),
      inspectedById: req.user.id,
    } as any);
    const saved = await repo().save(inspection);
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
