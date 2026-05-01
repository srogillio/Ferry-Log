import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { FerryShift } from './FerryShift';
import { Employee } from './Employee';
import { ShiftRole, ShiftRoleValues } from './enums';

@Entity('ferry_person_shifts')
export class FerryPersonShift {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => FerryShift, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shift_id' })
  shift!: FerryShift;

  @Column({ name: 'shift_id', type: 'uuid' })
  shiftId!: string;

  @ManyToOne(() => Employee, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'person_id' })
  person!: Employee;

  @Column({ name: 'person_id', type: 'uuid' })
  personId!: string;

  @Column({ type: 'enum', enum: ShiftRoleValues })
  role!: ShiftRole;

  @Column({ name: 'actual_start', type: 'time', nullable: true })
  actualStart?: string | null;

  @Column({ name: 'actual_end', type: 'time', nullable: true })
  actualEnd?: string | null;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
