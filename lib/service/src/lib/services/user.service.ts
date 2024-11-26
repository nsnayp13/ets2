import {Injectable} from "@nestjs/common";
import {EntityManager} from "@mikro-orm/postgresql";
import {UserEntity} from "../entity";
import {UserID, ID} from "@ets/types";


@Injectable()
export class UserService {
  constructor(private readonly em: EntityManager) {
  }

  async findAll(): Promise<UserEntity[]> {
    return this.em.getRepository(UserEntity).findAll();
  }

  async findOne(id: ID<UserID>): Promise<UserEntity> {
    return this.em.getRepository(UserEntity).findOne(id);
  }

  // async create(id: ID<UserID>): Promise<UserEntity> {}

}
