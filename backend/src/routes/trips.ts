import { Router } from 'express';
import { Between, FindOptionsWhere, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Trip } from '../entities/Trip';

const router = Router();
const repo = () => AppDataSource.getRepository(Trip);

const tripFormSchema = z.object({
  ferryId: z.string().uuid(),
  shiftId: z.string().uuid().optional().nullable(),
  departureLocation: z.string(),
  departureTime: z.string(),
  arrivalLocation: z.string(),
  arrivalTime: z.string(),
  numberOfCars: z.number().int().nonnegative().default(0),
  numberOfTrucks: z.number().int().nonnegative().default(0),
  numberOfRVs: z.number().int().nonnegative().default(0),
  totalVehiclesLeft: z.number().int().nonnegative().default(0),
  numberOfPeopleWalking: z.number().int().nonnegative().default(0),
  numberOfPeopleInVehicles: z.number().int().nonnegative().default(0),
  tide: z.string().optional().nullable(),
  windDirection: z.string().optional().nullable(),
  windForce: z.number().int().default(0),
  landing: z.number().int().default(0),
  skyOc: z.number().int().default(0),
  helmsmanId: z.string().uuid().optional().nullable(),
  stability: z.boolean().optional().nullable(),
});

type TripDtoInput = z.infer<typeof tripFormSchema>;

const toEntity = (input: Partial<TripDtoInput>): Partial<Trip> => {
  const out: Partial<Trip> = { ...input } as any;
  if (input.departureTime) out.departureTime = new Date(input.departureTime);
  if (input.arrivalTime) out.arrivalTime = new Date(input.arrivalTime);
  return out;
};

const reviveResponse = (t: Trip) => ({
  ...t,
  ferryName: t.ferry?.name,
});

const buildFilter = (query: any): FindOptionsWhere<Trip> => {
  const where: FindOptionsWhere<Trip> = {};
  if (query.ferryId) where.ferryId = String(query.ferryId);
  if (query.startDate && query.endDate) {
    where.departureTime = Between(new Date(query.startDate), new Date(query.endDate));
  } else if (query.startDate) {
    where.departureTime = MoreThanOrEqual(new Date(query.startDate));
  } else if (query.endDate) {
    where.departureTime = LessThanOrEqual(new Date(query.endDate));
  }
  return where;
};

router.get('/', async (req, res, next) => {
  try {
    const trips = await repo().find({
      where: buildFilter(req.query),
      order: { departureTime: 'DESC' },
    });
    res.json(trips.map(reviveResponse));
  } catch (err) { next(err); }
});

router.get('/summary', async (req, res, next) => {
  try {
    const trips = await repo().find({ where: buildFilter(req.query) });
    const summary = {
      totalTrips: trips.length,
      totalCars: trips.reduce((s, t) => s + t.numberOfCars, 0),
      totalTrucks: trips.reduce((s, t) => s + t.numberOfTrucks, 0),
      totalRVs: trips.reduce((s, t) => s + t.numberOfRVs, 0),
      totalVehicles: trips.reduce((s, t) => s + t.totalVehiclesLeft, 0),
      totalPeopleWalking: trips.reduce((s, t) => s + t.numberOfPeopleWalking, 0),
      totalPeopleInVehicles: trips.reduce((s, t) => s + t.numberOfPeopleInVehicles, 0),
      totalPeople: trips.reduce(
        (s, t) => s + t.numberOfPeopleWalking + t.numberOfPeopleInVehicles,
        0
      ),
    };
    res.json(summary);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const trip = await repo().findOne({ where: { id: req.params.id } });
    if (!trip) { res.status(404).json({ error: 'Trip not found' }); return; }
    res.json(reviveResponse(trip));
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = tripFormSchema.parse(req.body);
    const trip = repo().create(toEntity(data) as Trip);
    const saved = await repo().save(trip);
    const reloaded = await repo().findOne({ where: { id: saved.id } });
    res.status(201).json(reviveResponse(reloaded!));
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = tripFormSchema.partial().parse(req.body);
    const existing = await repo().findOne({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Trip not found' }); return; }
    Object.assign(existing, toEntity(data));
    await repo().save(existing);
    const reloaded = await repo().findOne({ where: { id: existing.id } });
    res.json(reviveResponse(reloaded!));
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await repo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
