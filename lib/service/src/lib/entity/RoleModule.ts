import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { AppModule } from './AppModule';
import { Role } from './Role';

@Entity({ schema: 'app' })
export class RoleModule {
  [OptionalProps]?: 'readAccess' | 'writeAccess';

  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => AppModule, nullable: true })
  module?: AppModule;

  @ManyToOne({ entity: () => Role, nullable: true })
  role?: Role;

  @Property({ default: false })
  readAccess: boolean = false;

  @Property({ default: false })
  writeAccess: boolean = false;
}
