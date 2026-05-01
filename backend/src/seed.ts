import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { Ferry } from './entities/Ferry';
import { Employee } from './entities/Employee';
import { ShiftLocation } from './entities/enums';

const FERRY_NAMES = [
  'Esperanza "Hope" Andrade',
  'John W. Johnson',
  'Robert H. Dedman',
  'Ray Stoker Jr.',
  'Dewitt C. Greer',
  'Robert C. Lanier',
  'Gibb Gilchrist',
];

const DEMO_EMPLOYEES: { name: string; jobTitle: string; location: ShiftLocation; abs: boolean }[] = [
  { name: 'Alex Captain',     jobTitle: 'Captain',          location: 'GALVESTON',     abs: true  },
  { name: 'Bailey Mate',      jobTitle: 'Relief Captain',   location: 'GALVESTON',     abs: true  },
  { name: 'Casey Deckhand',   jobTitle: 'Deckhand',         location: 'GALVESTON',     abs: false },
  { name: 'Devon Engineer',   jobTitle: 'Engineer',         location: 'GALVESTON',     abs: false },
  { name: 'Erin Captain',     jobTitle: 'Captain',          location: 'PORT ARANSAS',  abs: true  },
  { name: 'Frankie Deckhand', jobTitle: 'Deckhand',         location: 'PORT ARANSAS',  abs: false },
  { name: 'Greer Tech',       jobTitle: 'Maintenance Tech', location: 'PORT ARANSAS',  abs: false },
  { name: 'Harper Dispatch',  jobTitle: 'Dispatcher',       location: 'GALVESTON',     abs: false },
];

export async function runSeed() {
  const ferryRepo = AppDataSource.getRepository(Ferry);
  const empRepo = AppDataSource.getRepository(Employee);

  const ferryCount = await ferryRepo.count();
  if (ferryCount === 0) {
    console.log('Seeding ferries...');
    await ferryRepo.save(FERRY_NAMES.map((name) => ferryRepo.create({ name, isActive: true })));
  } else {
    console.log(`Ferries already seeded (${ferryCount} rows). Skipping.`);
  }

  const empCount = await empRepo.count();
  if (empCount === 0) {
    console.log('Seeding demo employees...');
    await empRepo.save(DEMO_EMPLOYEES.map((e) => empRepo.create({ ...e, isActive: true })));
  } else {
    console.log(`Employees already seeded (${empCount} rows). Skipping.`);
  }
}

if (require.main === module) {
  AppDataSource.initialize()
    .then(runSeed)
    .then(() => {
      console.log('Seed complete.');
      return AppDataSource.destroy();
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
