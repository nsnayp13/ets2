import {ApiBearerAuth, ApiParam, ApiResponse, ApiTags} from "@nestjs/swagger";
import {Controller, Get, Param, UseGuards} from "@nestjs/common";
import {AuthGuard} from "../guards/auth.guard";
import {InjectRepository} from "@mikro-orm/nestjs";
import {ClientEntity} from "../service/entity/client.entity";
import {EntityRepository} from "@mikro-orm/postgresql";
import {ProductEntity} from "../service/testEntity/product.entity";
import {OfferEntity} from "../service/testEntity/offer.entity";
import {PartnerMapEntity} from "../service/testEntity/partner-map.entity";
import {DiscountBrandEntity} from "../service/entity/discount-brand.entity";
import {AccountEntity} from "../service/entity/account.entity";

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
    @InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
    @InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
    @InjectRepository(PartnerMapEntity) private partnerMapRepo: EntityRepository<PartnerMapEntity>,
    @InjectRepository(DiscountBrandEntity) private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
    @InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
  ) {
  }

  @ApiResponse({
    status: 200,
    description: 'Поиск предложений',
    type: String,
    isArray: true
  })
  @ApiParam({
    name: 'productId',
    type: String,
    description: 'Артикул товара (oem)',

  })
  @Get(':productId/offer')
  async offers(@Param() params: { productId: number }): Promise<any> {

    //const products = await this.productRepo.findOneOrFail(params.productId);

    const offerIds = (await this.offerRepo.find({
      isActual: true,
      rest: {$gt: 0},
      priceList: {status: 'Wk'},
      product: {brand: {$ne: null}, crossGroup: {products: params.productId}}
    }, {
      fields: ['id'],
    })).map(o => o.id);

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
        rest: o.rest
      }
    })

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

    const offerIds = (await this.offerRepo.find({
      isActual: true,
      rest: {$gt: 0},
      priceList: {status: 'Wk'},
      product: {brand: {$ne: null}, crossGroup: {products: {$in: products.map(p => p.id)}}}
    }, {
      fields: ['id'],
    })).map(o => o.id);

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
