import {Injectable, NotFoundException} from '@nestjs/common';
import {EntityManager, EntityRepository} from '@mikro-orm/postgresql';
import {InjectRepository} from "@mikro-orm/nestjs";
import {ClientEntity} from "../entity/client.entity";
import {AddressEntity} from "../entity/address.entity";
import {ContractorEntity} from "../entity/contractor.entity";

@Injectable()
export class ClientService {
  constructor(
    private readonly em: EntityManager,
    @InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
    @InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
  ) {
  }

  getRepo(): EntityRepository<ClientEntity> {
    return this.clientRepo
  }

  async findOne(id: number): Promise<ClientEntity> {
    const client = await this.clientRepo.findOne(id);
    if (!client) {
      throw new NotFoundException(`client by id ${id} not found`)
    }
    return client
  }

  async getAddresses(client: ClientEntity): Promise<AddressEntity[]> {
    return this.addressRepo.find({clientAddress: {client}})
  }


  /* Возвращает список клиентов, которые не покупали (реализации) за период, */
  async findUnsaledPeriod(period: { start: Date, end: Date }) {
    return this.clientRepo.find({
      clientContractors: {
        contractor: {
          realizations: {

            $or: [
              {period: {$lte: period.start, $gte: period.end}},
              {id: null}
            ],

            period: {$gte: period.end},

            // id: null,
            // period: {$gte: period.start, $lte: period.end}
          }
        }
      }
    })
  }


}
