export type OfferFilterType = {
  //customerId: number,
  ids?: number[],
  crossGroupIdOld?: number;
  productIds?: number[],
  priceListIds?: number[],
  brandIds?: number[],
  priceListActive?: boolean,
  inSale?: boolean,
}


export type OfferClientResponse = {
  id: number,
  productId: number,
  brand: string,
  oem: string,
  name: string,
  price: {
    actual: number,
    old: number,
  }

  rest: number,
  multQty: number,


}
export type OfferUserResponse = OfferClientResponse & {
  priceId: number
}
