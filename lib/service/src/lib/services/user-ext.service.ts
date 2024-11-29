import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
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

  async createUserExt(userExtFields: UserExtFields): Promise<UserExtEntity> {
    const userExtEntity = new UserExtEntity();

    userExtEntity.user = {
      id: userExtFields.userId
    };
    userExtEntity.provider = userExtFields.providerId;
    userExtEntity.ext = userExtFields.ext;

    await this.em.persistAndFlush(userExtEntity);

    return userExtEntity;
  }

  async updateUserExt(
    id: ID<UserExtID>,
    updateUserExtDto
  ): Promise<UserExtEntity | null> {
    const userExt = await this.findOne(id);

    if (!userExt) {
      throw new HttpException('UserExt does not exist', HttpStatus.NOT_FOUND);
    }

    userExt.user = updateUserExtDto.userId;
    userExt.provider = updateUserExtDto.providerId;
    userExt.ext = updateUserExtDto.ext;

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
