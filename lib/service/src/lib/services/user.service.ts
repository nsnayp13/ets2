import {Injectable} from "@nestjs/common";
import {EntityManager} from "@mikro-orm/postgresql";
import {User} from "../entity";


@Injectable()
export class UserService {
  constructor(private readonly em: EntityManager) {
  }

  async findAll(): Promise<User[]> {
    return this.em.getRepository(User).findAll();
  }


}
