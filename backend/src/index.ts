import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { AppDataSource } from './data-source';
import { requireAuth, attachCurrentUser } from './middleware/auth';
import { errorHandler } from './middleware/error';
import ferriesRouter from './routes/ferries';
import tripsRouter from './routes/trips';
import usersRouter from './routes/users';
import employeesRouter from './routes/employees';
import shiftsRouter from './routes/shifts';
import shiftPersonsRouter from './routes/shiftPersons';
import inspectionsRouter from './routes/inspections';
import crewTemplatesRouter, { memberRouter } from './routes/crewTemplates';
import shiftNotesRouter from './routes/shiftNotes';
import { runSeed } from './seed';

const port = parseInt(process.env.PORT ?? '3001', 10);

async function main() {
  await AppDataSource.initialize();
  console.log('Database connection established');

  if (process.env.SEED_ON_START === 'true') {
    await runSeed();
  }

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true, credentials: true }));
  app.use(express.json());
  app.use(morgan('dev'));

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api', requireAuth, attachCurrentUser);
  app.use('/api/ferries', ferriesRouter);
  app.use('/api/trips', tripsRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/employees', employeesRouter);
  app.use('/api/shifts', shiftsRouter);
  app.use('/api/shift-persons', shiftPersonsRouter);
  app.use('/api/inspections', inspectionsRouter);
  app.use('/api/crew-templates', crewTemplatesRouter);
  app.use('/api/crew-template-members', memberRouter);
  app.use('/api/shift-notes', shiftNotesRouter);

  app.use(errorHandler);

  app.listen(port, () => {
    console.log(`Ferry Log backend listening on :${port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start backend:', err);
  process.exit(1);
});
