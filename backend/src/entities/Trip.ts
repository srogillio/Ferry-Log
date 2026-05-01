import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Ferry } from './Ferry';
import { Employee } from './Employee';
import { FerryShift } from './FerryShift';

@Entity('trips')
@Index(['departureTime'])
export class Trip {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Ferry, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ferry_id' })
  ferry!: Ferry;

  @Column({ name: 'ferry_id', type: 'uuid' })
  ferryId!: string;

  @ManyToOne(() => FerryShift, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id' })
  shift?: FerryShift | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true })
  shiftId?: string | null;

  @Column({ name: 'departure_location', type: 'text' })
  departureLocation!: string;

  @Column({ name: 'departure_time', type: 'timestamptz' })
  departureTime!: Date;

  @Column({ name: 'arrival_location', type: 'text' })
  arrivalLocation!: string;

  @Column({ name: 'arrival_time', type: 'timestamptz' })
  arrivalTime!: Date;

  @Column({ name: 'number_of_cars', type: 'int', default: 0 })
  numberOfCars!: number;

  @Column({ name: 'number_of_trucks', type: 'int', default: 0 })
  numberOfTrucks!: number;

  @Column({ name: 'number_of_rvs', type: 'int', default: 0 })
  numberOfRVs!: number;

  @Column({ name: 'total_vehicles_left', type: 'int', default: 0 })
  totalVehiclesLeft!: number;

  @Column({ name: 'number_of_people_walking', type: 'int', default: 0 })
  numberOfPeopleWalking!: number;

  @Column({ name: 'number_of_people_in_vehicles', type: 'int', default: 0 })
  numberOfPeopleInVehicles!: number;

  @Column({ type: 'text', nullable: true })
  tide?: string | null;

  @Column({ name: 'wind_direction', type: 'text', nullable: true })
  windDirection?: string | null;

  @Column({ name: 'wind_force', type: 'int', default: 0 })
  windForce!: number;

  @Column({ type: 'int', default: 0 })
  landing!: number;

  @Column({ name: 'sky_oc', type: 'int', default: 0 })
  skyOc!: number;

  @ManyToOne(() => Employee, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'helmsman_id' })
  helmsman?: Employee | null;

  @Column({ name: 'helmsman_id', type: 'uuid', nullable: true })
  helmsmanId?: string | null;

  @Column({ type: 'boolean', nullable: true })
  stability?: boolean | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
