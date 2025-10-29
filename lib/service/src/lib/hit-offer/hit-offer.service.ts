import { Injectable } from '@nestjs/common';

/**
 * HitOffer Service
 *
 * @description Оркестратор бизнес-логики для HitOffer.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class HitOfferService {}
