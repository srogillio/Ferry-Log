import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { FerryShift } from './FerryShift';
import { Ferry } from './Ferry';
import { ShiftNoteType, ShiftNoteTypeValues } from './enums';

@Entity('ferry_shift_notes')
export class FerryShiftNote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'note_id', type: 'text' })
  noteId!: string;

  @Column({ type: 'text' })
  note!: string;

  @Column({ name: 'note_type', type: 'enum', enum: ShiftNoteTypeValues, nullable: true })
  noteType?: ShiftNoteType | null;

  @ManyToOne(() => FerryShift, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shift_id' })
  shift!: FerryShift;

  @Column({ name: 'shift_id', type: 'uuid' })
  shiftId!: string;

  @ManyToOne(() => Ferry, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ferry_id' })
  ferry!: Ferry;

  @Column({ name: 'ferry_id', type: 'uuid' })
  ferryId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
