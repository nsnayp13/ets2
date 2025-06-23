import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ScoringReport } from './ScoringReport';

@Entity({ schema: 'mngr' })
export class ScoringComment {
	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'text', nullable: true })
	content?: string;

	@ManyToOne({ entity: () => ScoringReport, nullable: true })
	report?: ScoringReport;
}
