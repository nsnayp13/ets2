import { Injectable } from '@nestjs/common';
import { StoPostEntity } from './sto-post.entity';
import { StoPostRepository } from './sto-post.repository';

@Injectable()
export class StoPostService {
	constructor(private readonly stoPostRepository: StoPostRepository) {}

	async getActiveList(): Promise<StoPostEntity[]> {
		return this.stoPostRepository.findActiveOrdered();
	}
}
