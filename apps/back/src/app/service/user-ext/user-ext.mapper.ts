import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';

import { Injectable, NotFoundException } from '@nestjs/common';
import {UserExtResponse} from "@ets/types";
import {UserExtEntity} from "./user-ext.entity";
import { UserExtDto } from './user-ext.dto';
import { InjectRepository } from '@mikro-orm/nestjs';
import { UserEntity } from '../user/user.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';


@Injectable()
export class UserExtMapper {
  constructor(
    private readonly em: EntityManager,
    @InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
    @InjectRepository(CallProviderEntity) private providerRepo: EntityRepository<CallProviderEntity>
  ) {
  }

  entityToResponse(entity: UserExtEntity): UserExtResponse {
    return {
      id: entity.id,
      ext: entity.ext,
      userId: entity.user.id,
      providerId: entity.provider.id
    }
  }

  async dtoToEntity(dto: Partial<UserExtDto>): Promise<UserExtEntity> {
    const user = await this.userRepo.findOne({id: dto.userId});
    if (!user) {
      throw new NotFoundException(`user with id ${dto.userId} not found`)
    }
    const provider = await this.providerRepo.findOne({id: dto.providerId});
    if (!user) {
      throw new NotFoundException(`provider with id ${dto.providerId} not found`)
    }

    const userExt: any = {
      ext: dto.ext,
      user: user,
      provider: provider
    }

    if(dto.id) {
      userExt.id = dto.id;
    }

    return userExt
  }
}
