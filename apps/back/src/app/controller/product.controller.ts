import {ApiBearerAuth, ApiParam, ApiResponse, ApiTags} from "@nestjs/swagger";
import {Controller, Get, Param, UseGuards} from "@nestjs/common";
import {AuthGuard} from "../guards/auth.guard";
import {InjectEntityManager, InjectRepository} from "@mikro-orm/nestjs";
import {ClientEntity} from "../service/entity/client.entity";
import {EntityRepository, EntityManager, raw} from "@mikro-orm/postgresql";
import {ProductEntity} from "../service/testEntity/product.entity";
import {OfferEntity} from "../service/testEntity/offer.entity";
import {PartnerMapEntity} from "../service/testEntity/partner-map.entity";
import {DiscountBrandEntity} from "../service/entity/discount-brand.entity";
import {AccountEntity} from "../service/entity/account.entity";
import {ProductService} from "../service/product/product.service";
import {OfferService} from "../service/offer/offer.service";
import {ClientService} from "../service/client/client.service";
import {CallEntity} from "../service/testEntity/call.entity";
import {ContactPhoneEntity} from "../service/entity/contact-phone.entity";
import {ClientQb} from "../service/client/client.qb";
import {UserEntity} from "../service/user/user.entity";
import {RealizationEntity} from "../service/testEntity/realization.entity";


export type ProductFind = {
  availCrossOnStore: boolean
  availCrossPartner: boolean
  availSelfOnStore: boolean
  availSelfPartner: boolean
  brand: string;
  hitKey: string;
  id: number;
  oem: string;
  /* @deprecated */
  partner: number
  title: string
  total: number
}


@ApiTags('product')
@Controller('product')
export class ProductController {
  constructor(
    private em: EntityManager,
    @InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
    @InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
    @InjectRepository(PartnerMapEntity) private partnerMapRepo: EntityRepository<PartnerMapEntity>,
    @InjectRepository(DiscountBrandEntity) private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
    @InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
    @InjectRepository(CallEntity) private callRepo: EntityRepository<CallEntity>,
    @InjectRepository(ContactPhoneEntity) private contactPhoneRepo: EntityRepository<ContactPhoneEntity>,
    @InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
    @InjectRepository(RealizationEntity) private realRepo: EntityRepository<RealizationEntity>,
    private productService: ProductService,
    private offerService: OfferService,
    private clientService: ClientService,
    private clientQb: ClientQb
  ) {
  }


  @ApiResponse({
    status: 200,
    description: 'findUnsaled',
    type: String,
    isArray: true
  })

  @Get('findUnsaled')
  async findUnsaled(@Param() params: { article: string }): Promise<any> {

    const period = {
      start: new Date('2024-08-01'),
      end: new Date('2024-12-01')
    }
    const periodReport = {
      start: new Date('2024-12-01'),
      end: new Date('2024-12-31')
    }

    const clientIds = await this.clientService.noRealizationPeriod(period);
    const clientIdsHasReal = await this.clientService.hasRealizationPeriod(periodReport);
    const users = await this.userRepo.find({active: true});


    const realizations = await this.realRepo.find({
      period: {$gte: periodReport.start, $lte: periodReport.end},
      contractor: {clientContractors: {client: {id: {$in: clientIds.map(c => c.id)}}}}
    }, {populate: ['contractor.clientContractors.client.company'], populateWhere: 'infer'})

    const callQb = this.em.createQueryBuilder(CallEntity);

    const firstCallsIds = await callQb
      .andWhere({companyDepartment: {id: {$in: clientIds.map(c => c.id)}}, user: {$ne: null}})
      .andWhere({dc: {$gte: periodReport.start, $lte: periodReport.end}})
      .groupBy(['companyDepartment', 'user'])
      .select(['companyDepartment', 'user', raw(`min(id) as id`)])
      .execute();

    const firstCalls = await this.callRepo.find({id: {$in: firstCallsIds.map(c => c.id)}}, {populate: ['user', 'companyDepartment']});


    const data = [];


    users.map(u => {
      const calls = firstCalls.filter((call) => call.user.id === u.id)
      const reals = realizations.filter(real => real.authorId === u.id)
      const ClientRealsSet = new Set()
      data.push({
        userId: u.id,
        fullName: `${u.lastName} ${u.name}`,
        calls: calls.map(call => ({
          id: call.id,
          dateCreate: call.dc,
          //client: call.companyDepartment,
          client: call.companyDepartment.id,
          company: call.companyDepartment.company.id,
          incoming: call.incoming
        })),
        reals: reals.map(real => {
            ClientRealsSet.add(real.contractor.clientContractors[0].client.id)
            return {
              id: real.id,
              dateCreate:
              real.period,
              sum:
              real.debit,
              client:
              real.contractor.clientContractors[0].client.id,
              company:
              real.contractor.clientContractors[0].client.company.id,
            }
          },
        ),
        clientsSaleTotal: Array.from(ClientRealsSet).length
      })
    })


    data.forEach(item => {
      item.clientCalledTotal = item.calls.length;
      item.clientCalledOutgoingTotal = item.calls.filter(call => !call.incoming).length;
      item.clientCalledOutgoingToSaleTotal = item.calls.filter(call => !call.incoming).filter(i => item.reals.find(r => r.client === i.client)).length;
      item.clientsCallToSaleTotal = item.calls.filter(i => item.reals.find(r => r.client === i.client)).length;
      item.clientsSaleWithoutCalls = item.clientsSaleTotal - item.clientsCallToSaleTotal;
    })


    return data


    //
    // const calls3Ids = this.callRepo.find({
    //
    //     companyDepartment: {id: {$in: clientIds.map(c => c.id)}},
    //     dc: {$gte: periodReport.start, $lte: periodReport.end}
    //
    // }, {
    //   //fields: ['id', 'calls.id', 'calls.incoming', 'calls.companyDepartment.id'],
    //   //populate: ['calls'],
    //   //populateWhere: 'infer',
    //   //limit: 10
    // },);
    //
    //
    //
    // const calls2 = this.userRepo.find({
    //   calls: {
    //     companyDepartment: {id: {$in: clientIds.map(c => c.id)}},
    //     dc: {$gte: periodReport.start, $lte: periodReport.end}
    //   }
    // }, {
    //   fields: ['id', 'calls.id', 'calls.incoming', 'calls.companyDepartment.id'],
    //   populate: ['calls'],
    //   populateWhere: 'infer',
    //   limit: 10
    // },);
    //
    // return calls2
    //
    //
    // const clients = await this.clientService.getRepo().find({id: {$in: clientIds.map(c => c.id)}}, {
    //   populate: [
    //     'clientContacts.contact.phones.phoneNumber'
    //   ]
    // });
    // const phones = await this.contactPhoneRepo.find({contact: {clientContact: {client: {id: {$in: clientIds.map(c => c.id)}}}}})
    //
    // //return phones
    // //const phones = clients.map(client => client.clientContacts.map(contact=> contact.contact.phones.map(phone=>phone)))
    // const callQb = this.em.createQueryBuilder(CallEntity);
    // const firstCallsIds = await callQb
    //   .andWhere({phoneNumber: phones.map((phone => phone.phoneNumber))})
    //   .andWhere({dc: {$gte: periodReport.start, $lte: periodReport.end}})
    //   .groupBy(['phoneNumber', 'user'])
    //   .select(['phoneNumber', 'user', raw(`min(id) as id`)])
    //   .execute();
    // const firstCalls = this.callRepo.find({id: {$in: firstCallsIds.map(c => c.id)}});
    //
    //
    // // const clientIdsHasRealizations = await this.clientQb.create().hasRealizationPeriod(period).andWhere({id: {$in: clientIds.map(c => c.id)}})
    //
    // return firstCalls

  }


  @ApiResponse({
    status: 200,
    description: 'Поиск товаров по артикулу (oem)',
    type: String,
    isArray: true
  })
  @ApiParam({
    name: 'article',
    type: String,
    description: 'Артикул товара (oem)',

  })
  @Get('product/find/:article')
  async address(@Param() params: { article: string }): Promise<any> {

    const products = await this.productRepo.find({
      oem: params.article,
      brand: {treated: true, markDeletion: false, id: {$ne: 19010}}
    });


    const offerIds = (await this.productService.offersActualByProduct(products[0])).map(o => o.id);

    const offers = await this.offerRepo.find({
      id: {$in: offerIds}
    }, {
      populate: ['product.brand', 'priceList.department']
    });

    const partnerMaps = await this.partnerMapRepo.findAll({populate: ['to', 'from']});
    const account = await this.accountRepo.findOneOrFail(4225, {populate: ['clientAccount.client.department']})
    const accountDiscounts = await this.discountBrandRepo.find({account}, {populate: ['discount', 'discountNew']});

    return offers.map(o => {
      const vector = partnerMaps.find(p => p.to.id === account.clientAccount.client.department.id && p.from.id === o.priceList.department.id);
      const discountBrand = accountDiscounts.find(d => d.brand.id === o.product.brand.id);

      return {
        id: o.id,
        productId: o.product.id,
        name: o.name,
        brand: o.product.brand.code,
        crossGroupId: o.product.crossGroup.id,
        price: o.price,
        priceCalculated: o.price * (vector?.coef ?? 1) * (discountBrand?.discount?.coef ?? 1),
        srok: (vector.srok ?? 0),
        rest: o.rest,
        priceListId: o.priceList.id
      }
    })

  }

}
