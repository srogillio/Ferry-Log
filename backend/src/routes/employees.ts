import { Router } from 'express';
import { AppDataSource } from '../data-source';
import { Employee } from '../entities/Employee';
import { ShiftLocationValues } from '../entities/enums';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const where: any = { isActive: true };
    if (req.query.location) {
      const loc = String(req.query.location);
      if (!ShiftLocationValues.includes(loc as any)) {
        res.status(400).json({ error: 'Invalid location' });
        return;
      }
      where.location = loc;
    }
    const employees = await AppDataSource.getRepository(Employee).find({
      where,
      order: { name: 'ASC' },
    });
    res.json(employees.map((e) => ({
      id: e.id,
      name: e.name,
      jobTitle: e.jobTitle ?? '',
      abs: e.abs,
    })));
  } catch (err) { next(err); }
});

export default router;
