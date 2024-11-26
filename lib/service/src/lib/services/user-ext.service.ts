import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ID, UserExtID } from '@ets/types';
import { UserExtEntity } from '../entity';


@Injectable()
export class UserExtService {
  constructor(private readonly em: EntityManager) {
  }

  async findAll(): Promise<UserExtEntity[]> {
    console.log('UserExtEntity', UserExtEntity);

    return this.em.getRepository(UserExtEntity).findAll();
  }

  async findOne(id: ID<UserExtID>): Promise<UserExtEntity> {
    return this.em.getRepository(UserExtEntity).findOne(id);
  }
}
