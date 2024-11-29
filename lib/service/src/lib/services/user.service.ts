import {Injectable} from "@nestjs/common";
import {EntityManager} from "@mikro-orm/postgresql";
import {UserEntity} from "../entity";
import {UserID, ID, UserFields} from "@ets/types";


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

  async create(fields: UserFields): Promise<UserEntity> {
    const user = new UserEntity();
    user.name = fields.name;
    user.lastName = fields.lastName;
    user.active = fields.active;
    await this.em.persistAndFlush(user);
    return user
  }

 // async create(id: ID<UserID>): Promise<UserEntity> {}

}
