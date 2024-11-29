import {Injectable, NotFoundException} from '@nestjs/common';
import {EntityManager, EntityRepository} from '@mikro-orm/postgresql';
import {InjectRepository} from "@mikro-orm/nestjs";
import {CallProviderEntity} from "../call-provider/call-provider.entity";
import {UserExtEntity} from "./user-ext.entity";
import {UserEntity} from "../user/user.entity";
import {CreateUserExtDto, UpdateUserExtDto} from "./user-ext.dto";


@Injectable()
export class UserExtService {
  constructor(
    private readonly em: EntityManager,
    @InjectRepository(UserExtEntity) private userExtRepo: EntityRepository<UserExtEntity>,
    @InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
    @InjectRepository(CallProviderEntity) private providerRepo: EntityRepository<CallProviderEntity>
  ) {
  }

  async findAll(): Promise<UserExtEntity[]> {
    return this.em.getRepository(UserExtEntity).findAll();
  }

  async findOne(id: number): Promise<UserExtEntity> {
    return this.userExtRepo.findOne(id);
  }


  async create(dto: CreateUserExtDto): Promise<UserExtEntity> {
    const user = await this.userRepo.findOne({id: dto.userId});
    if (!user) {
      throw new NotFoundException(`user with id ${dto.userId} not found`)
    }
    const provider = await this.providerRepo.findOne({id: dto.providerId});
    if (!user) {
      throw new NotFoundException(`provider with id ${dto.providerId} not found`)
    }
    const userExt = this.userExtRepo.create({
      user,
      ext: dto.ext,
      provider: provider
    })
    await this.em.persistAndFlush(userExt);
    return userExt
  }

  async update(id: number, dto: UpdateUserExtDto): Promise<UserExtEntity> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      throw new NotFoundException(`userExt with id ${id} not found`)
    }
    await this.em.persistAndFlush(userExt);
    return userExt;
  }

  async delete(id: number): Promise<boolean> {
    const userExt = await this.findOne(id);
    if (!userExt) {
      throw new NotFoundException(`userExt with id ${id} not found`)
    }
    await this.em.removeAndFlush(userExt);
    return true;
  }
}
