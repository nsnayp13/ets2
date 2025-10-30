import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallRepository } from './call.repository';

/**
 * Call Service
 *
 * @description Оркестратор бизнес-логики для Call.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class CallService {
	constructor(
		private readonly em: EntityManager,
		private readonly callRepo: CallRepository,
	) {}
}
