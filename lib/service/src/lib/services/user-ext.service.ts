import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ID, UserExt, UserExtID } from '@ets/types';
import { UserExtEntity } from '../entity';


@Injectable()
export class UserExtService {
  constructor(private readonly em: EntityManager) {}

  async findAll(): Promise<UserExtEntity[]> {
    return this.em.getRepository(UserExtEntity).findAll();
  }

  async findOne(id: ID<UserExtID>): Promise<UserExtEntity> {
    console.log('findOne service', id);

    return this.em.getRepository(UserExtEntity).findOne(id);
  }

  async createUserExt(userExt: UserExt): Promise<any> {
    // const userExtCreate = this.em.create(UserExtEntity, userExt);
    // await this.em.persistAndFlush(userExt);
    // return userExtCreate;
    return 1;
  }

  async updateUserExt(
    id: ID<UserExtID>,
    UserExtEntity
  ): Promise<UserExtEntity | null> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      return null;
    }

    // if (username) {
    //   userExt.username = username;
    // }
    // if (email) {
    //   userExt.email = email;
    // }

    // await this.em.persistAndFlush(userExt);
    return userExt;
  }

  async deleteUserExt(id: ID<UserExtID>): Promise<boolean> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      return false;
    }

    // await this.em.removeAndFlush(userExt);
    return true;
  }
}
