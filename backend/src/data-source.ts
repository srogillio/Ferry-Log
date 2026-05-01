import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Ferry } from './entities/Ferry';
import { Employee } from './entities/Employee';
import { User } from './entities/User';
import { Trip } from './entities/Trip';
import { FerryShift } from './entities/FerryShift';
import { FerryPersonShift } from './entities/FerryPersonShift';
import { FerryInspection } from './entities/FerryInspection';
import { FerryShiftNote } from './entities/FerryShiftNote';
import { CrewTemplate } from './entities/CrewTemplate';
import { CrewTemplateMember } from './entities/CrewTemplateMember';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USER ?? 'ferrylog',
  password: process.env.DB_PASSWORD ?? 'ferrylog',
  database: process.env.DB_NAME ?? 'ferrylog',
  synchronize: process.env.DB_SYNC !== 'false',
  logging: process.env.DB_LOGGING === 'true',
  entities: [
    Ferry,
    Employee,
    User,
    Trip,
    FerryShift,
    FerryPersonShift,
    FerryInspection,
    FerryShiftNote,
    CrewTemplate,
    CrewTemplateMember,
  ],
});
