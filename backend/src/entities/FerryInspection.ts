import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Ferry } from './Ferry';
import { FerryShift } from './FerryShift';
import { User } from './User';

@Entity('ferry_inspections')
export class FerryInspection {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Ferry, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ferry_id' })
  ferry!: Ferry;

  @Column({ name: 'ferry_id', type: 'uuid' })
  ferryId!: string;

  @ManyToOne(() => FerryShift, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id' })
  shift?: FerryShift | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true })
  shiftId?: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inspected_by_id' })
  inspectedBy!: User;

  @Column({ name: 'inspected_by_id', type: 'uuid' })
  inspectedById!: string;

  @Column({ name: 'inspection_date', type: 'timestamptz' })
  inspectionDate!: Date;

  @Column({ type: 'boolean', default: false })
  cleanliness!: boolean;

  @Column({ name: 'fire_life_equip', type: 'boolean', default: false })
  fireLifeEquip!: boolean;

  @Column({ name: 'navigation_lights', type: 'boolean', default: false })
  navigationLights!: boolean;

  @Column({ type: 'boolean', default: false })
  steering!: boolean;

  @Column({ name: 'general_alarm', type: 'boolean', default: false })
  generalAlarm!: boolean;

  @Column({ name: 'ship_whistle', type: 'boolean', default: false })
  shipWhistle!: boolean;

  @Column({ type: 'boolean', default: false })
  radios!: boolean;

  @Column({ type: 'boolean', default: false })
  radars!: boolean;

  @Column({ name: 'vessel_serviced', type: 'boolean', default: false })
  vesselServiced!: boolean;

  @Column({ name: 'sewage_pumped', type: 'boolean', default: false })
  sewagePumped!: boolean;

  @Column({ name: 'water_topped_off', type: 'boolean', default: false })
  waterToppedOff!: boolean;

  @Column({ name: 'fuel_received', type: 'numeric', precision: 10, scale: 2, default: 0 })
  fuelReceived!: number;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
