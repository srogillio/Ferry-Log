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
import { User } from './User';
import {
  ShiftLocation,
  ShiftLocationValues,
  ShiftStatus,
  ShiftStatusValues,
} from './enums';

@Entity('ferry_shifts')
@Index(['shiftDate'])
export class FerryShift {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'shift_date', type: 'date' })
  shiftDate!: string;

  @Column({ name: 'shift_start_time', type: 'time' })
  shiftStartTime!: string;

  @Column({ name: 'shift_end_time', type: 'time' })
  shiftEndTime!: string;

  @Column({ type: 'enum', enum: ShiftLocationValues })
  location!: ShiftLocation;

  @ManyToOne(() => Ferry, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ferry_id' })
  ferry!: Ferry;

  @Column({ name: 'ferry_id', type: 'uuid' })
  ferryId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor!: User;

  @Column({ name: 'supervisor_id', type: 'uuid' })
  supervisorId!: string;

  @Column({ type: 'enum', enum: ShiftStatusValues, default: 'Scheduled' })
  status!: ShiftStatus;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
