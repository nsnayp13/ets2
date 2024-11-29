import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ID, UserExtFields, UserExtID } from '@ets/types';
import { UserExtEntity } from '../entity';


@Injectable()
export class UserExtService {
  constructor(private readonly em: EntityManager) {}

  async findAll(): Promise<UserExtEntity[]> {
    return this.em.getRepository(UserExtEntity).findAll();
  }

  async findOne(id: ID<UserExtID>): Promise<UserExtEntity> {
    return this.em.getRepository(UserExtEntity).findOne(id);
  }


  async createUserExt(UserExtFields: UserExtFields): Promise<UserExtEntity> {
    const UserExtEnt = new UserExtEntity();

    UserExtEnt.user.id = UserExtFields.userId
    UserExtEnt.provider = UserExtFields.providerId;
    UserExtEnt.ext = UserExtFields.ext;

    await this.em.persistAndFlush(UserExtEnt);

    return UserExtEnt;
  }

  async updateUserExt(
    id: ID<UserExtID>,
    UserExtEntity
  ): Promise<UserExtEntity | null> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      return null;
    }

    await this.em.persistAndFlush(userExt);
    return userExt;
  }

  async deleteUserExt(id: ID<UserExtID>): Promise<boolean> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      return false;
    }

    await this.em.removeAndFlush(userExt);
    return true;
  }
}
