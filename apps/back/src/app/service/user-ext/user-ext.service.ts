import {Injectable, NotFoundException} from '@nestjs/common';
import {EntityManager, EntityRepository} from '@mikro-orm/postgresql';
import {InjectRepository} from "@mikro-orm/nestjs";
import {CallProviderEntity} from "../call-provider/call-provider.entity";
import {UserExtEntity} from "./user-ext.entity";
import {UserEntity} from "../user/user.entity";
import {CreateUserExtDto, UpdateUserExtDto} from "./user-ext.dto";
import { UserExtMapper } from './user-ext.mapper';


@Injectable()
export class UserExtService {
  constructor(
    private readonly em: EntityManager,
    @InjectRepository(UserExtEntity) private userExtRepo: EntityRepository<UserExtEntity>,
    @InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
    @InjectRepository(CallProviderEntity) private providerRepo: EntityRepository<CallProviderEntity>,
    private userExtMapper: UserExtMapper
  ) {
  }

  async findAll(): Promise<UserExtEntity[]> {
    return this.em.getRepository(UserExtEntity).findAll();
  }

  async findOne(id: number): Promise<UserExtEntity> {
    return this.userExtRepo.findOne(id);
  }

  async create(dto: CreateUserExtDto): Promise<UserExtEntity> {
    const createUserExtDto = await this.userExtMapper.dtoToEntity(dto)
    const createUserExtEntity = this.userExtRepo.create(createUserExtDto);

    await this.em.persistAndFlush(createUserExtEntity);
    return createUserExtEntity
  }

  async update(id: number, updateUserExtDto: UpdateUserExtDto): Promise<UserExtEntity> {
    const userExt = await this.userExtRepo.findOne({id: id});

    const updateUserExtDtoModel = await this.userExtMapper.dtoToEntity(updateUserExtDto)
    this.em.assign(userExt, updateUserExtDtoModel);

    await this.em.persistAndFlush(userExt);
    return userExt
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
