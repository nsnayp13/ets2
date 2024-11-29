import {Injectable} from '@nestjs/common';
import {EntityManager} from '@mikro-orm/postgresql';
import {CallProviderResponse} from "@ets/types";
import {CallProviderEntity} from "./call-provider.entity";


@Injectable()
export class CallProviderService {
  constructor(
    private readonly em: EntityManager,
  ) {
  }

  async findAll(): Promise<CallProviderResponse[]> {
    return (await this.em.getRepository(CallProviderEntity).findAll()).map(provider => ({
      id: provider.id,
      name: provider.name
    }));
  }
}
