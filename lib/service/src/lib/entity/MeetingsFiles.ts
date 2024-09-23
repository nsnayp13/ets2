import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Meetings } from './Meetings';

@Entity({ schema: 'cstmr' })
export class MeetingsFiles {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255 })
  filename!: string;

  @ManyToOne({ entity: () => Meetings, index: 'fki_meetings_files_fkey_meeting' })
  meeting!: Meetings;

  @Property({ length: 20, nullable: true })
  type?: string;
}
