import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { DepartmentEntity } from '../department.entity';
import { DepartmentMapRepository } from './department-map.repository';

@Entity({ schema: 'partner', tableName: 'partner_map', repository: () => DepartmentMapRepository })
export class DepartmentMapEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => DepartmentEntity, fieldName: 'partner_id_from' })
	from: DepartmentEntity;

	@ManyToOne({ entity: () => DepartmentEntity, fieldName: 'partner_id_to' })
	to!: DepartmentEntity;

	@Property({ nullable: false })
	srok: number;

	@Property({ columnType: 'float8', defaultRaw: '1', nullable: false })
	coef: number;

	@Property({ nullable: true })
	airTimeframe?: number;

	@Property({ columnType: 'int2', nullable: true })
	airPrice: number | null;

	@Property({ default: true })
	active = true;

	@Property({ default: false })
	airActive = false;
}
