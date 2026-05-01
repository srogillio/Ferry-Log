import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { CrewTemplate } from './CrewTemplate';
import { Employee } from './Employee';
import { ShiftRole, ShiftRoleValues } from './enums';

@Entity('crew_template_members')
export class CrewTemplateMember {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => CrewTemplate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'crew_template_id' })
  crewTemplate!: CrewTemplate;

  @Column({ name: 'crew_template_id', type: 'uuid' })
  crewTemplateId!: string;

  @ManyToOne(() => Employee, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'person_id' })
  person!: Employee;

  @Column({ name: 'person_id', type: 'uuid' })
  personId!: string;

  @Column({ type: 'enum', enum: ShiftRoleValues })
  role!: ShiftRole;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;
}
