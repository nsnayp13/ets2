import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { BrandEntity, FileEntity, UserEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { RefundBrandResponsibleOutput } from './model/refund-brand-responsible.output';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { BrandOutput } from '../brand/brand.output';
import { BrandOutputMapper } from '../brand/brand-output.mapper';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';

/**
 * Поля `user`, `brand`, `files` — как у `LoyaltyProductOutputResolver`: FKDataLoader + мапперы Output.
 */
@Resolver(() => RefundBrandResponsibleOutput)
@UseGuards(AuthGuard)
export class RefundBrandResponsibleOutputResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly brandOutputMapper: BrandOutputMapper,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() parent: RefundBrandResponsibleOutput): Promise<UserOutput | null> {
		/** Прямой find по PK: надёжнее FKDataLoader при смешении типов ключа в батче. */
		const entity = await this.em.findOne(UserEntity, parent.userId);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => BrandOutput, { nullable: true })
	async brand(@Parent() parent: RefundBrandResponsibleOutput): Promise<BrandOutput | null> {
		const entity = await this.em.findOne(BrandEntity, parent.brandId);
		return entity ? this.brandOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => [FileOutput], { nullable: true })
	async files(@Parent() parent: RefundBrandResponsibleOutput): Promise<FileOutput[]> {
		const ids = parent.fileIds ?? [];
		if (ids.length === 0) {
			return [];
		}
		const loader = this.fkDataLoader.create<FileEntity>(FileEntity);
		const entities = await Promise.all(ids.map(fileId => loader.load(fileId)));
		return entities
			.filter((e): e is FileEntity => e !== null)
			.map(e => this.fileOutputMapper.entityToOutput(e));
	}
}
