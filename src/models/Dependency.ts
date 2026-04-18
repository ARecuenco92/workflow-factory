import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Task } from './Task';

@Entity({ name: 'dependency' })
export class Dependency {
  @PrimaryGeneratedColumn('uuid')
  dependencyId!: string;

  @ManyToOne(() => Task)
  @JoinColumn({ name: 'taskId' })
  task!: Task;

  @ManyToOne(() => Task)
  @JoinColumn({ name: 'requiredTaskId' })
  requiredTask!: Task;

  @Column({ default: false })
  resolved!: boolean;
}
