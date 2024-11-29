import {EntityManager} from "@mikro-orm/postgresql";

import {Injectable} from "@nestjs/common";
import {UserExtResponse} from "@ets/types";
import {UserExtEntity} from "./user-ext.entity";


@Injectable()
export class UserExtMapper {
  constructor(private readonly em: EntityManager) {
  }

  entityToResponse(entity: UserExtEntity): UserExtResponse {
    return {
      id: entity.id,
      ext: entity.ext,
      userId: entity.user.id,
      providerId: entity.provider.id
    }
  }

}
