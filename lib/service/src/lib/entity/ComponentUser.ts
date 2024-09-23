import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Component} from './Component';
import {User} from './User';

@Entity({schema: 'membership'})
export class ComponentUser {
  [OptionalProps]?: 'read' | 'write';

  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => Component,})
  component!: Component;

  @ManyToOne({entity: () => User,})
  user!: User;

  @Property({default: false})
  read: boolean = false;

  @Property({default: false})
  write: boolean = false;

  @Property({columnType: 'text', nullable: true})
  description?: string;
}
