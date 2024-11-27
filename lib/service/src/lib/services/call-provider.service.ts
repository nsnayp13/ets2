import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CallProvider } from '../entity/CallProvider';

@Injectable()
export class CallProviderService {
  constructor(
    private readonly em: EntityManager,
  ) {
  }

  async findAll(): Promise<CallProvider[]> {
    return this.em.getRepository(CallProvider).findAll();
  }
}
