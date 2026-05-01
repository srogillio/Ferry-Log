import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { CrewTemplate } from '../entities/CrewTemplate';
import { CrewTemplateMember } from '../entities/CrewTemplateMember';
import { ShiftRoleValues } from '../entities/enums';

const router = Router();
const tmplRepo = () => AppDataSource.getRepository(CrewTemplate);
const memberRepo = () => AppDataSource.getRepository(CrewTemplateMember);

const templateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  captainId: z.string().uuid(),
});

router.get('/', async (req, res, next) => {
  try {
    const where: any = {};
    if (req.query.captainId) where.captainId = String(req.query.captainId);
    const templates = await tmplRepo().find({ where, order: { name: 'ASC' } });
    res.json(templates);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const data = templateSchema.parse(req.body);
    const tmpl = tmplRepo().create(data as any);
    const saved = await tmplRepo().save(tmpl);
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = templateSchema.partial().parse(req.body);
    const existing = await tmplRepo().findOne({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Template not found' }); return; }
    Object.assign(existing, data);
    const saved = await tmplRepo().save(existing);
    res.json(saved);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await tmplRepo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});

router.get('/:id/members', async (req, res, next) => {
  try {
    const members = await memberRepo().find({
      where: { crewTemplateId: req.params.id },
      order: { role: 'ASC' },
    });
    res.json(members.map((m) => ({
      id: m.id,
      crewTemplateId: m.crewTemplateId,
      personId: m.personId,
      personName: m.person?.name,
      personJobTitle: m.person?.jobTitle ?? '',
      role: m.role,
      notes: m.notes ?? '',
    })));
  } catch (err) { next(err); }
});

export default router;

export const memberRouter = Router();

const memberSchema = z.object({
  crewTemplateId: z.string().uuid(),
  personId: z.string().uuid(),
  role: z.enum(ShiftRoleValues as [string, ...string[]]),
  notes: z.string().optional().nullable(),
});

memberRouter.post('/', async (req, res, next) => {
  try {
    const data = memberSchema.parse(req.body);
    const member = memberRepo().create(data as any);
    const saved = await memberRepo().save(member);
    const reloaded = await memberRepo().findOne({ where: { id: (saved as any).id } });
    const m = reloaded!;
    res.status(201).json({
      id: m.id,
      crewTemplateId: m.crewTemplateId,
      personId: m.personId,
      personName: m.person?.name,
      personJobTitle: m.person?.jobTitle ?? '',
      role: m.role,
      notes: m.notes ?? '',
    });
  } catch (err) { next(err); }
});

memberRouter.delete('/:id', async (req, res, next) => {
  try {
    await memberRepo().delete(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
});
