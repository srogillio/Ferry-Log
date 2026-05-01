import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from './User';

@Entity('crew_templates')
export class CrewTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'captain_id' })
  captain!: User;

  @Column({ name: 'captain_id', type: 'uuid' })
  captainId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
