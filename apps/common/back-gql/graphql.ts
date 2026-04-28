import { gql } from 'apollo-angular';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /** BigInt custom scalar type */
  BigInt: { input: number; output: number; }
  /** A date-time string at UTC, such as 2019-12-03T09:54:33Z, compliant with the date-time format. */
  DateTime: { input: any; output: any; }
  /** The `JSON` scalar type represents JSON values as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSON: { input: any; output: any; }
  /** The `JSONObject` scalar type represents JSON objects as specified by [ECMA-404](http://www.ecma-international.org/publications/files/ECMA-ST/ECMA-404.pdf). */
  JSONObject: { input: any; output: any; }
  /** RefundRequestId custom scalar type */
  RefundRequestId: { input: number; output: number; }
  /** The `Upload` scalar type represents a file upload. */
  Upload: { input: any; output: any; }
};

export type AccountCreateInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  apiEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  branchId?: InputMaybe<Scalars['Int']['input']>;
  clientId: Scalars['Int']['input'];
  complexEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  contractorDefaultId?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  hideCheap?: InputMaybe<Scalars['Boolean']['input']>;
  hideCheapValue?: InputMaybe<Scalars['Int']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  maxHitCount?: InputMaybe<Scalars['Int']['input']>;
  minOrderSum?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
};

export type AccountDetail = {
  __typename?: 'AccountDetail';
  active: Scalars['Boolean']['output'];
  apiEnabled: Scalars['Boolean']['output'];
  clientName: Scalars['String']['output'];
  complexEnabled: Scalars['Boolean']['output'];
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  loyaltyEnabled: Scalars['Boolean']['output'];
  minOrderSum: Scalars['Float']['output'];
};

export type AccountFilterInput = {
  /** Фильтр по активности */
  active?: InputMaybe<Scalars['Boolean']['input']>;
  /** Фильтр по ID клиентов */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Фильтр по ID компаний */
  companyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Фильтр по email (частичное совпадение) */
  email?: InputMaybe<Scalars['String']['input']>;
  /** Фильтр по email (точное совпадение) */
  emailExact?: InputMaybe<Scalars['String']['input']>;
  /** Фильтр по ID аккаунтов */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type AccountFilterInputClientCtx = {
  /** Фильтр по активности */
  active?: InputMaybe<Scalars['Boolean']['input']>;
  /** Фильтр по email (частичное совпадение) */
  email?: InputMaybe<Scalars['String']['input']>;
  /** Фильтр по email (точное совпадение) */
  emailExact?: InputMaybe<Scalars['String']['input']>;
  /** Фильтр по ID аккаунтов */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type AccountOutput = {
  __typename?: 'AccountOutput';
  active?: Maybe<Scalars['Boolean']['output']>;
  apiEnabled?: Maybe<Scalars['Boolean']['output']>;
  branch?: Maybe<DepartmentOutput>;
  branchId?: Maybe<Scalars['Int']['output']>;
  client?: Maybe<ClientOutput>;
  company?: Maybe<CompanyOutput>;
  complexEnabled?: Maybe<Scalars['Boolean']['output']>;
  contractorDefault?: Maybe<ContractorOutput>;
  contractorDefaultId?: Maybe<Scalars['Int']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  discountId?: Maybe<Scalars['Int']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  hideCheap?: Maybe<Scalars['Boolean']['output']>;
  hideCheapValue?: Maybe<Scalars['Int']['output']>;
  id: Scalars['Int']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  maxHitCount?: Maybe<Scalars['Int']['output']>;
  minOrderSum?: Maybe<Scalars['Int']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  onlyLimitedOffers?: Maybe<Scalars['Boolean']['output']>;
  orders: Array<OrderOutput>;
  phone?: Maybe<Scalars['BigInt']['output']>;
  secondName?: Maybe<Scalars['String']['output']>;
};

export type AccountPatchInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  apiEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  branchId?: InputMaybe<Scalars['Int']['input']>;
  complexEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  contractorDefaultId?: InputMaybe<Scalars['Int']['input']>;
  discountId?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  hideCheap?: InputMaybe<Scalars['Boolean']['input']>;
  hideCheapValue?: InputMaybe<Scalars['Int']['input']>;
  id: Scalars['Int']['input'];
  lastName?: InputMaybe<Scalars['String']['input']>;
  maxHitCount?: InputMaybe<Scalars['Int']['input']>;
  minOrderSum?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  onlyLimitedOffers?: InputMaybe<Scalars['Boolean']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
};

export type AccountSearch = {
  __typename?: 'AccountSearch';
  active: Scalars['Boolean']['output'];
  clientName?: Maybe<Scalars['String']['output']>;
  email: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

export type AddressCreateInput = {
  addressCustom?: InputMaybe<Scalars['String']['input']>;
  addressString?: InputMaybe<Scalars['String']['input']>;
  area?: InputMaybe<Scalars['String']['input']>;
  areaFiasId?: InputMaybe<Scalars['String']['input']>;
  areaKladrId?: InputMaybe<Scalars['String']['input']>;
  areaType?: InputMaybe<Scalars['String']['input']>;
  areaTypeFull?: InputMaybe<Scalars['String']['input']>;
  areaWithType?: InputMaybe<Scalars['String']['input']>;
  beltwayDistance?: InputMaybe<Scalars['String']['input']>;
  beltwayHit?: InputMaybe<Scalars['String']['input']>;
  block?: InputMaybe<Scalars['String']['input']>;
  blockType?: InputMaybe<Scalars['String']['input']>;
  blockTypeFull?: InputMaybe<Scalars['String']['input']>;
  capitalMarker?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  cityArea?: InputMaybe<Scalars['String']['input']>;
  cityDistrict?: InputMaybe<Scalars['String']['input']>;
  cityDistrictFiasId?: InputMaybe<Scalars['String']['input']>;
  cityDistrictKladrId?: InputMaybe<Scalars['String']['input']>;
  cityDistrictType?: InputMaybe<Scalars['String']['input']>;
  cityDistrictTypeFull?: InputMaybe<Scalars['String']['input']>;
  cityDistrictWithType?: InputMaybe<Scalars['String']['input']>;
  cityFiasId?: InputMaybe<Scalars['String']['input']>;
  cityKladrId?: InputMaybe<Scalars['String']['input']>;
  cityType?: InputMaybe<Scalars['String']['input']>;
  cityTypeFull?: InputMaybe<Scalars['String']['input']>;
  cityWithType?: InputMaybe<Scalars['String']['input']>;
  clientId: Scalars['Float']['input'];
  country?: InputMaybe<Scalars['String']['input']>;
  fiasId?: InputMaybe<Scalars['String']['input']>;
  fiasLevel?: InputMaybe<Scalars['String']['input']>;
  flat?: InputMaybe<Scalars['String']['input']>;
  flatArea?: InputMaybe<Scalars['String']['input']>;
  flatPrice?: InputMaybe<Scalars['String']['input']>;
  flatType?: InputMaybe<Scalars['String']['input']>;
  flatTypeFull?: InputMaybe<Scalars['String']['input']>;
  geoLat?: InputMaybe<Scalars['String']['input']>;
  geoLon?: InputMaybe<Scalars['String']['input']>;
  historyValues?: InputMaybe<Scalars['String']['input']>;
  house?: InputMaybe<Scalars['String']['input']>;
  houseFiasId?: InputMaybe<Scalars['String']['input']>;
  houseKladrId?: InputMaybe<Scalars['String']['input']>;
  houseType?: InputMaybe<Scalars['String']['input']>;
  houseTypeFull?: InputMaybe<Scalars['String']['input']>;
  kladrId?: InputMaybe<Scalars['String']['input']>;
  metro?: InputMaybe<Scalars['String']['input']>;
  okato?: InputMaybe<Scalars['String']['input']>;
  oktmo?: InputMaybe<Scalars['String']['input']>;
  postalBox?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  qcGeo?: InputMaybe<Scalars['String']['input']>;
  region?: InputMaybe<Scalars['String']['input']>;
  regionFiasId?: InputMaybe<Scalars['String']['input']>;
  regionKladrId?: InputMaybe<Scalars['String']['input']>;
  regionType?: InputMaybe<Scalars['String']['input']>;
  regionTypeFull?: InputMaybe<Scalars['String']['input']>;
  regionWithType?: InputMaybe<Scalars['String']['input']>;
  settlement?: InputMaybe<Scalars['String']['input']>;
  settlementFiasId?: InputMaybe<Scalars['String']['input']>;
  settlementKladrId?: InputMaybe<Scalars['String']['input']>;
  settlementType?: InputMaybe<Scalars['String']['input']>;
  settlementTypeFull?: InputMaybe<Scalars['String']['input']>;
  settlementWithType?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  squareMeterPrice?: InputMaybe<Scalars['String']['input']>;
  street?: InputMaybe<Scalars['String']['input']>;
  streetFiasId?: InputMaybe<Scalars['String']['input']>;
  streetKladrId?: InputMaybe<Scalars['String']['input']>;
  streetType?: InputMaybe<Scalars['String']['input']>;
  streetTypeFull?: InputMaybe<Scalars['String']['input']>;
  streetWithType?: InputMaybe<Scalars['String']['input']>;
  taxOffice?: InputMaybe<Scalars['String']['input']>;
  taxOfficeLegal?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type AddressOutput = {
  __typename?: 'AddressOutput';
  addressCustom?: Maybe<Scalars['String']['output']>;
  addressString?: Maybe<Scalars['String']['output']>;
  area?: Maybe<Scalars['String']['output']>;
  areaFiasId?: Maybe<Scalars['String']['output']>;
  areaKladrId?: Maybe<Scalars['String']['output']>;
  areaType?: Maybe<Scalars['String']['output']>;
  areaTypeFull?: Maybe<Scalars['String']['output']>;
  areaWithType?: Maybe<Scalars['String']['output']>;
  beltwayDistance?: Maybe<Scalars['String']['output']>;
  beltwayHit?: Maybe<Scalars['String']['output']>;
  block?: Maybe<Scalars['String']['output']>;
  blockType?: Maybe<Scalars['String']['output']>;
  blockTypeFull?: Maybe<Scalars['String']['output']>;
  capitalMarker?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  cityArea?: Maybe<Scalars['String']['output']>;
  cityDistrict?: Maybe<Scalars['String']['output']>;
  cityDistrictFiasId?: Maybe<Scalars['String']['output']>;
  cityDistrictKladrId?: Maybe<Scalars['String']['output']>;
  cityDistrictType?: Maybe<Scalars['String']['output']>;
  cityDistrictTypeFull?: Maybe<Scalars['String']['output']>;
  cityDistrictWithType?: Maybe<Scalars['String']['output']>;
  cityFiasId?: Maybe<Scalars['String']['output']>;
  cityKladrId?: Maybe<Scalars['String']['output']>;
  cityType?: Maybe<Scalars['String']['output']>;
  cityTypeFull?: Maybe<Scalars['String']['output']>;
  cityWithType?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  fiasId?: Maybe<Scalars['String']['output']>;
  fiasLevel?: Maybe<Scalars['String']['output']>;
  flat?: Maybe<Scalars['String']['output']>;
  flatArea?: Maybe<Scalars['String']['output']>;
  flatPrice?: Maybe<Scalars['String']['output']>;
  flatType?: Maybe<Scalars['String']['output']>;
  flatTypeFull?: Maybe<Scalars['String']['output']>;
  geoLat?: Maybe<Scalars['String']['output']>;
  geoLon?: Maybe<Scalars['String']['output']>;
  historyValues?: Maybe<Scalars['String']['output']>;
  house?: Maybe<Scalars['String']['output']>;
  houseFiasId?: Maybe<Scalars['String']['output']>;
  houseKladrId?: Maybe<Scalars['String']['output']>;
  houseType?: Maybe<Scalars['String']['output']>;
  houseTypeFull?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  kladrId?: Maybe<Scalars['String']['output']>;
  metro?: Maybe<Scalars['String']['output']>;
  okato?: Maybe<Scalars['String']['output']>;
  oktmo?: Maybe<Scalars['String']['output']>;
  postalBox?: Maybe<Scalars['String']['output']>;
  postalCode?: Maybe<Scalars['String']['output']>;
  qcGeo?: Maybe<Scalars['String']['output']>;
  region?: Maybe<Scalars['String']['output']>;
  regionFiasId?: Maybe<Scalars['String']['output']>;
  regionKladrId?: Maybe<Scalars['String']['output']>;
  regionType?: Maybe<Scalars['String']['output']>;
  regionTypeFull?: Maybe<Scalars['String']['output']>;
  regionWithType?: Maybe<Scalars['String']['output']>;
  settlement?: Maybe<Scalars['String']['output']>;
  settlementFiasId?: Maybe<Scalars['String']['output']>;
  settlementKladrId?: Maybe<Scalars['String']['output']>;
  settlementType?: Maybe<Scalars['String']['output']>;
  settlementTypeFull?: Maybe<Scalars['String']['output']>;
  settlementWithType?: Maybe<Scalars['String']['output']>;
  source?: Maybe<Scalars['String']['output']>;
  squareMeterPrice?: Maybe<Scalars['String']['output']>;
  street?: Maybe<Scalars['String']['output']>;
  streetFiasId?: Maybe<Scalars['String']['output']>;
  streetKladrId?: Maybe<Scalars['String']['output']>;
  streetType?: Maybe<Scalars['String']['output']>;
  streetTypeFull?: Maybe<Scalars['String']['output']>;
  streetWithType?: Maybe<Scalars['String']['output']>;
  taxOffice?: Maybe<Scalars['String']['output']>;
  taxOfficeLegal?: Maybe<Scalars['String']['output']>;
  timezone?: Maybe<Scalars['String']['output']>;
};

export type AddressUpdateInput = {
  addressCustom?: InputMaybe<Scalars['String']['input']>;
  addressString?: InputMaybe<Scalars['String']['input']>;
  area?: InputMaybe<Scalars['String']['input']>;
  areaFiasId?: InputMaybe<Scalars['String']['input']>;
  areaKladrId?: InputMaybe<Scalars['String']['input']>;
  areaType?: InputMaybe<Scalars['String']['input']>;
  areaTypeFull?: InputMaybe<Scalars['String']['input']>;
  areaWithType?: InputMaybe<Scalars['String']['input']>;
  beltwayDistance?: InputMaybe<Scalars['String']['input']>;
  beltwayHit?: InputMaybe<Scalars['String']['input']>;
  block?: InputMaybe<Scalars['String']['input']>;
  blockType?: InputMaybe<Scalars['String']['input']>;
  blockTypeFull?: InputMaybe<Scalars['String']['input']>;
  capitalMarker?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  cityArea?: InputMaybe<Scalars['String']['input']>;
  cityDistrict?: InputMaybe<Scalars['String']['input']>;
  cityDistrictFiasId?: InputMaybe<Scalars['String']['input']>;
  cityDistrictKladrId?: InputMaybe<Scalars['String']['input']>;
  cityDistrictType?: InputMaybe<Scalars['String']['input']>;
  cityDistrictTypeFull?: InputMaybe<Scalars['String']['input']>;
  cityDistrictWithType?: InputMaybe<Scalars['String']['input']>;
  cityFiasId?: InputMaybe<Scalars['String']['input']>;
  cityKladrId?: InputMaybe<Scalars['String']['input']>;
  cityType?: InputMaybe<Scalars['String']['input']>;
  cityTypeFull?: InputMaybe<Scalars['String']['input']>;
  cityWithType?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  fiasId?: InputMaybe<Scalars['String']['input']>;
  fiasLevel?: InputMaybe<Scalars['String']['input']>;
  flat?: InputMaybe<Scalars['String']['input']>;
  flatArea?: InputMaybe<Scalars['String']['input']>;
  flatPrice?: InputMaybe<Scalars['String']['input']>;
  flatType?: InputMaybe<Scalars['String']['input']>;
  flatTypeFull?: InputMaybe<Scalars['String']['input']>;
  geoLat?: InputMaybe<Scalars['String']['input']>;
  geoLon?: InputMaybe<Scalars['String']['input']>;
  historyValues?: InputMaybe<Scalars['String']['input']>;
  house?: InputMaybe<Scalars['String']['input']>;
  houseFiasId?: InputMaybe<Scalars['String']['input']>;
  houseKladrId?: InputMaybe<Scalars['String']['input']>;
  houseType?: InputMaybe<Scalars['String']['input']>;
  houseTypeFull?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  kladrId?: InputMaybe<Scalars['String']['input']>;
  metro?: InputMaybe<Scalars['String']['input']>;
  okato?: InputMaybe<Scalars['String']['input']>;
  oktmo?: InputMaybe<Scalars['String']['input']>;
  postalBox?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  qcGeo?: InputMaybe<Scalars['String']['input']>;
  region?: InputMaybe<Scalars['String']['input']>;
  regionFiasId?: InputMaybe<Scalars['String']['input']>;
  regionKladrId?: InputMaybe<Scalars['String']['input']>;
  regionType?: InputMaybe<Scalars['String']['input']>;
  regionTypeFull?: InputMaybe<Scalars['String']['input']>;
  regionWithType?: InputMaybe<Scalars['String']['input']>;
  settlement?: InputMaybe<Scalars['String']['input']>;
  settlementFiasId?: InputMaybe<Scalars['String']['input']>;
  settlementKladrId?: InputMaybe<Scalars['String']['input']>;
  settlementType?: InputMaybe<Scalars['String']['input']>;
  settlementTypeFull?: InputMaybe<Scalars['String']['input']>;
  settlementWithType?: InputMaybe<Scalars['String']['input']>;
  source?: InputMaybe<Scalars['String']['input']>;
  squareMeterPrice?: InputMaybe<Scalars['String']['input']>;
  street?: InputMaybe<Scalars['String']['input']>;
  streetFiasId?: InputMaybe<Scalars['String']['input']>;
  streetKladrId?: InputMaybe<Scalars['String']['input']>;
  streetType?: InputMaybe<Scalars['String']['input']>;
  streetTypeFull?: InputMaybe<Scalars['String']['input']>;
  streetWithType?: InputMaybe<Scalars['String']['input']>;
  taxOffice?: InputMaybe<Scalars['String']['input']>;
  taxOfficeLegal?: InputMaybe<Scalars['String']['input']>;
  timezone?: InputMaybe<Scalars['String']['input']>;
};

export type AdminDashOraProductMoveOutput = {
  __typename?: 'AdminDashOraProductMoveOutput';
  bitrix?: Maybe<Scalars['JSON']['output']>;
  dateFactDealEnd?: Maybe<Scalars['DateTime']['output']>;
  datePlanDealEnd?: Maybe<Scalars['DateTime']['output']>;
  daysOverdue: Scalars['Int']['output'];
  deadline: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  deviantDays?: Maybe<Scalars['Int']['output']>;
  deviantDaysAcceptanceTarget?: Maybe<Scalars['Int']['output']>;
  deviantDaysPickingSource?: Maybe<Scalars['Int']['output']>;
  deviantDaysReceivedAtWarehouse?: Maybe<Scalars['Int']['output']>;
  deviantDaysRequest?: Maybe<Scalars['Int']['output']>;
  deviantDaysSendingToTk?: Maybe<Scalars['Int']['output']>;
  deviantDaysTransit?: Maybe<Scalars['Int']['output']>;
  dm: Scalars['DateTime']['output'];
  documentId: Scalars['BigInt']['output'];
  info?: Maybe<Scalars['JSON']['output']>;
  /** Ответственный менеджер по user.id = info.responsibleId */
  responsibleUser?: Maybe<UserOutput>;
  status: AdminDashOraProductMoveStatusOutput;
};

export type AdminDashOraProductMoveStatusOutput = {
  __typename?: 'AdminDashOraProductMoveStatusOutput';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type AdminOrderCreateFromLinesInput = {
  accountId: Scalars['Int']['input'];
  comment?: InputMaybe<Scalars['String']['input']>;
  lines: Array<AdminOrderCreateFromLinesLineInput>;
};

export type AdminOrderCreateFromLinesLineInput = {
  offerId: Scalars['Int']['input'];
  price: Scalars['Float']['input'];
  qty: Scalars['Float']['input'];
};

export type Alternative = {
  __typename?: 'Alternative';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  qty: Scalars['Int']['output'];
  stockType?: Maybe<StockType>;
};

export type BasketAddedOutput = {
  __typename?: 'BasketAddedOutput';
  accountId: Scalars['Int']['output'];
  basket: BasketModel;
};

export type BasketItemAddedOutput = {
  __typename?: 'BasketItemAddedOutput';
  accountId: Scalars['Int']['output'];
  basketId: Scalars['Int']['output'];
  offer: OfferCalculated;
};

export type BasketItemRemovedOutput = {
  __typename?: 'BasketItemRemovedOutput';
  accountId: Scalars['Int']['output'];
  basketId: Scalars['Int']['output'];
  /** ID элемента корзины (basketItem) */
  basketItemId: Scalars['BigInt']['output'];
  offerId: Scalars['BigInt']['output'];
};

export type BasketItemUpdatedOutput = {
  __typename?: 'BasketItemUpdatedOutput';
  accountId: Scalars['Int']['output'];
  basketId: Scalars['Int']['output'];
  offer: OfferCalculated;
};

export type BasketModel = {
  __typename?: 'BasketModel';
  /** Признак активности корзины */
  active?: Maybe<Scalars['Boolean']['output']>;
  /** Дата создания корзины */
  dc?: Maybe<Scalars['DateTime']['output']>;
  /** Уникальный идентификатор корзины */
  id: Scalars['ID']['output'];
  numberListId?: Maybe<Scalars['String']['output']>;
  /** Список рассчитанных предложений (товаров) в корзине */
  offers: Array<OfferCalculated>;
  /** ID владельца корзины */
  ownerId?: Maybe<Scalars['String']['output']>;
  /** Статус корзины (например, активна/закрыта) */
  status?: Maybe<Scalars['Float']['output']>;
  /** Сумма корзины */
  sum?: Maybe<Scalars['Float']['output']>;
  /** Название корзины */
  title?: Maybe<Scalars['String']['output']>;
  /** Видимость корзины для пользователя */
  visible?: Maybe<Scalars['Boolean']['output']>;
};

export type BasketRemovedOutput = {
  __typename?: 'BasketRemovedOutput';
  accountId: Scalars['Int']['output'];
  basketId: Scalars['Int']['output'];
};

export type BrandFilterInput = {
  code?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type BrandOutput = {
  __typename?: 'BrandOutput';
  code: Scalars['String']['output'];
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  mainBrandId: Scalars['Int']['output'];
  markDeletion: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  treated: Scalars['Boolean']['output'];
};

export type CallFilterInput = {
  /** Filter by calls without client (clientId is null) */
  clientIdNull?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by calls with linked client (client is not null) */
  clientRequired?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by minimum duration in seconds */
  durationMin?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by Call IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Limit number of results */
  limit?: InputMaybe<Scalars['Int']['input']>;
  /** Minimum call duration in seconds */
  minDuration?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by phone number (exact or normalized match) */
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  /** Filter by users (resolved to userIds before query) */
  user?: InputMaybe<UserFilterInput>;
  /** Filter by User IDs */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type CallFilterInputClientCtx = {
  /** Filter by calls without client (clientId is null) */
  clientIdNull?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by calls with linked client (client is not null) */
  clientRequired?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by minimum duration in seconds */
  durationMin?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by Call IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Limit number of results */
  limit?: InputMaybe<Scalars['Int']['input']>;
  /** Minimum call duration in seconds */
  minDuration?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by phone number (exact or normalized match) */
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
  /** Filter by users (resolved to userIds before query) */
  user?: InputMaybe<UserFilterInput>;
  /** Filter by User IDs */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type CallOutput = {
  __typename?: 'CallOutput';
  bitrixId?: Maybe<Scalars['String']['output']>;
  client?: Maybe<ClientOutput>;
  clientId?: Maybe<Scalars['Int']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  duration?: Maybe<Scalars['Int']['output']>;
  ext?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  incoming?: Maybe<Scalars['Boolean']['output']>;
  linkRecord?: Maybe<Scalars['String']['output']>;
  mango?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  phoneNumber?: Maybe<Scalars['String']['output']>;
  provider?: Maybe<CallProviderOutput>;
  providerId?: Maybe<Scalars['Int']['output']>;
  transcribe?: Maybe<Scalars['String']['output']>;
  user?: Maybe<UserOutput>;
  userId?: Maybe<Scalars['Int']['output']>;
};

export type CallProviderOutput = {
  __typename?: 'CallProviderOutput';
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
};

export type CallUpdateInput = {
  id: Scalars['ID']['input'];
  transcribe?: InputMaybe<Scalars['String']['input']>;
};

export type CatalogLevelOutput = {
  __typename?: 'CatalogLevelOutput';
  catalogLevelTypeId?: Maybe<Scalars['Int']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  hasChild?: Maybe<Scalars['Boolean']['output']>;
  hitsCount?: Maybe<Scalars['Int']['output']>;
  id: Scalars['Int']['output'];
  imagePath?: Maybe<Scalars['String']['output']>;
  isFoundProduct: Scalars['Boolean']['output'];
  name?: Maybe<Scalars['String']['output']>;
  parentId?: Maybe<Scalars['Int']['output']>;
  productId?: Maybe<Scalars['String']['output']>;
  productNumber?: Maybe<Scalars['String']['output']>;
  topId?: Maybe<Scalars['Int']['output']>;
  url?: Maybe<Scalars['String']['output']>;
};

/** Тип действия с товаром: пробит или заказан */
export enum CatalogProductActionType {
  Hit = 'HIT',
  Order = 'ORDER'
}

export type CatalogProductImageModel = {
  __typename?: 'CatalogProductImageModel';
  description?: Maybe<Scalars['String']['output']>;
  link: Scalars['String']['output'];
};

export type CatalogProductOutput = {
  __typename?: 'CatalogProductOutput';
  actionType?: Maybe<CatalogProductActionType>;
  brand?: Maybe<Scalars['String']['output']>;
  catalogLevelId: Scalars['Int']['output'];
  catalogProductId: Scalars['Int']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  images?: Maybe<Array<CatalogProductImageModel>>;
  info?: Maybe<Scalars['String']['output']>;
  isActual: Scalars['Boolean']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  originalProductId?: Maybe<Scalars['String']['output']>;
  originalProductNumber?: Maybe<Scalars['String']['output']>;
  placemarkHeight?: Maybe<Scalars['Float']['output']>;
  placemarkWidth?: Maybe<Scalars['Float']['output']>;
  placemarkX?: Maybe<Scalars['Float']['output']>;
  placemarkY?: Maybe<Scalars['Float']['output']>;
  positionNumber?: Maybe<Scalars['String']['output']>;
  productId?: Maybe<Scalars['String']['output']>;
  productIdInt?: Maybe<Scalars['String']['output']>;
  productNumber?: Maybe<Scalars['String']['output']>;
  qty?: Maybe<Scalars['String']['output']>;
  stockType?: Maybe<StockType>;
  url?: Maybe<Scalars['String']['output']>;
};

export type ClientAnalysCreateInput = {
  clientId: Scalars['Int']['input'];
};

export type ClientAnalysFilterInput = {
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by ClientAnalys IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by status */
  status?: InputMaybe<Scalars['String']['input']>;
};

export type ClientAnalysOutput = {
  __typename?: 'ClientAnalysOutput';
  clientId: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  result?: Maybe<Scalars['JSONObject']['output']>;
  scope?: Maybe<Scalars['Int']['output']>;
  status: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type ClientFilterInput = {
  /** Filter by account IDs */
  accountIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by company IDs */
  companyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Search by company name (partial, case-insensitive). Min 3 chars for lookup. */
  companyName?: InputMaybe<Scalars['String']['input']>;
  /** Filter by createdAt period [from, to] */
  createdAt?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by department IDs */
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by client IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by infoFillPercent range [from, to] */
  infoFillPercent?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Фильтр по лояльности компании: loyalty.enabled = true → только клиенты с включённой лояльностью */
  loyalty?: InputMaybe<ClientLoyaltyFilterInput>;
  /** Фильтр по Ozon: ozon.enabled = true → только клиенты с контактом-участником Ozon (BonusPerson) */
  ozon?: InputMaybe<ClientOzonFilterInput>;
  /** Filter by responsible user IDs */
  responsibleIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type ClientLoyaltyFilterInput = {
  /** Только клиенты, у чьей компании лояльность включена (LoyaltyEntity.enabled) */
  enabled: Scalars['Boolean']['input'];
};

export type ClientLoyaltySummaryFilterInput = {
  /** Только при включённой лояльности у компании (LoyaltyEntity.enabled) */
  loyaltyEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Период явными датами [от, до] для расчёта начислений/списаний за период */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period */
  periodType?: InputMaybe<Period>;
};

export type ClientLoyaltySummaryOutput = {
  __typename?: 'ClientLoyaltySummaryOutput';
  accruedForPeriod: Scalars['Float']['output'];
  allAccrued: Scalars['Float']['output'];
  allSpent: Scalars['Float']['output'];
  freeRemainder: Scalars['Float']['output'];
  freeRemainderAfterBurn: Scalars['Float']['output'];
  pointsToBurn: Scalars['Float']['output'];
  spentForPeriod: Scalars['Float']['output'];
};

export type ClientOutput = {
  __typename?: 'ClientOutput';
  accountFirstDateCreate?: Maybe<Scalars['DateTime']['output']>;
  accounts?: Maybe<Array<AccountOutput>>;
  addresses?: Maybe<Array<AddressOutput>>;
  callDurationLast30Days?: Maybe<Scalars['Int']['output']>;
  callFirstDate?: Maybe<Scalars['DateTime']['output']>;
  callLastDate?: Maybe<Scalars['DateTime']['output']>;
  callSuccessLastDate?: Maybe<Scalars['DateTime']['output']>;
  calls?: Maybe<Array<CallOutput>>;
  clientStatDay?: Maybe<ClientStatDayOutput>;
  company?: Maybe<CompanyOutput>;
  companyHasRealization: Scalars['Boolean']['output'];
  companyId: Scalars['Int']['output'];
  completless?: Maybe<Scalars['Boolean']['output']>;
  contacts?: Maybe<Array<ContactOutput>>;
  contractors?: Maybe<Array<ContractorOutput>>;
  createdAt: Scalars['DateTime']['output'];
  department?: Maybe<DepartmentOutput>;
  departmentCreatedDate?: Maybe<Scalars['DateTime']['output']>;
  departmentId: Scalars['Int']['output'];
  description?: Maybe<Scalars['String']['output']>;
  firstAccountSourceId?: Maybe<Scalars['Int']['output']>;
  hasAccountEnabledAccess: Scalars['Boolean']['output'];
  hasAccountEnabledApi: Scalars['Boolean']['output'];
  hitManagerPercent?: Maybe<Scalars['Float']['output']>;
  hitsSum: Scalars['Float']['output'];
  id: Scalars['Int']['output'];
  info?: Maybe<Scalars['JSON']['output']>;
  infoFillPercent?: Maybe<Scalars['Int']['output']>;
  isHasAccountEnabled: Scalars['Boolean']['output'];
  lastActive?: Maybe<Scalars['DateTime']['output']>;
  loyaltySummary?: Maybe<ClientLoyaltySummaryOutput>;
  meetingLastDateCreate?: Maybe<Scalars['DateTime']['output']>;
  monthsSinceCreation?: Maybe<Scalars['Int']['output']>;
  monthsWithoutPurchase?: Maybe<Scalars['Int']['output']>;
  orders?: Maybe<Array<OrderOutput>>;
  ozonSummary?: Maybe<ClientOzonSummaryOutput>;
  pontentialLabel?: Maybe<Scalars['String']['output']>;
  potential?: Maybe<Scalars['Int']['output']>;
  purchaseFrequency?: Maybe<Scalars['Int']['output']>;
  realizations?: Maybe<Array<RealizationOutput>>;
  responsible?: Maybe<UserOutput>;
  responsibleAssignedDate?: Maybe<Scalars['DateTime']['output']>;
  responsibleId: Scalars['Int']['output'];
  salesDynamics?: Maybe<Scalars['Float']['output']>;
  statusBrakComment?: Maybe<Scalars['String']['output']>;
  statusId?: Maybe<Scalars['Int']['output']>;
  summary?: Maybe<Array<SaleSummary>>;
  typeService?: Maybe<Array<TypeServiceOutput>>;
};


export type ClientOutputAccountsArgs = {
  filter?: InputMaybe<AccountFilterInputClientCtx>;
};


export type ClientOutputCallsArgs = {
  filter?: InputMaybe<CallFilterInputClientCtx>;
};


export type ClientOutputClientStatDayArgs = {
  filter: ClientStatFilterInput;
};


export type ClientOutputHitsSumArgs = {
  filter?: InputMaybe<HitFilterInputClientCtx>;
};


export type ClientOutputLoyaltySummaryArgs = {
  filter?: InputMaybe<ClientLoyaltySummaryFilterInput>;
};


export type ClientOutputOzonSummaryArgs = {
  filter?: InputMaybe<ClientOzonSummaryFilterInput>;
};


export type ClientOutputRealizationsArgs = {
  filter?: InputMaybe<RealizationFilterInputClientCtx>;
};


export type ClientOutputSummaryArgs = {
  filter?: InputMaybe<RealizationSummaryFilterInputClientCtx>;
};

export type ClientOzonFilterInput = {
  /** Только клиенты, у которых есть контакт с участником Ozon (Contact -> BonusPerson) */
  enabled: Scalars['Boolean']['input'];
};

export type ClientOzonSummaryFilterInput = {
  /** Период [от, до] для расчёта начислений/списаний за период */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.) */
  periodType?: InputMaybe<Period>;
};

export type ClientOzonSummaryOutput = {
  __typename?: 'ClientOzonSummaryOutput';
  accruedForPeriod: Scalars['Float']['output'];
  allAccrued: Scalars['Float']['output'];
  allSpent: Scalars['Float']['output'];
  freeRemainder: Scalars['Float']['output'];
  freeRemainderAfterBurn: Scalars['Float']['output'];
  pointsToBurn: Scalars['Float']['output'];
  spentForPeriod: Scalars['Float']['output'];
};

export type ClientPatchInput = {
  companyId?: InputMaybe<Scalars['Int']['input']>;
  completless?: InputMaybe<Scalars['Boolean']['input']>;
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['Int']['input'];
  info?: InputMaybe<Scalars['JSON']['input']>;
  potential?: InputMaybe<Scalars['Int']['input']>;
  responsibleId?: InputMaybe<Scalars['Int']['input']>;
  statusBrakComment?: InputMaybe<Scalars['String']['input']>;
  statusId?: InputMaybe<Scalars['Int']['input']>;
  typeServiceIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type ClientPotentialQueryCreateInput = {
  accepted?: InputMaybe<Scalars['Boolean']['input']>;
  acceptedDate?: InputMaybe<Scalars['DateTime']['input']>;
  acceptedUserId?: InputMaybe<Scalars['Int']['input']>;
  companyDepartmentId: Scalars['Int']['input'];
  value: Scalars['Int']['input'];
};

export type ClientPotentialQueryFilterInput = {
  /** Filter by accepted status */
  accepted?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by acceptedDate */
  acceptedDate?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by acceptedDate period [from, to] */
  acceptedPeriod?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by Accepted User IDs */
  acceptedUserIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Company Department IDs */
  companyDepartmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by dateCreate */
  dateCreate?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by ClientPotentialQuery IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by User IDs */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type ClientPotentialQueryOutput = {
  __typename?: 'ClientPotentialQueryOutput';
  accepted?: Maybe<Scalars['Boolean']['output']>;
  acceptedDate?: Maybe<Scalars['DateTime']['output']>;
  acceptedUser?: Maybe<UserOutput>;
  acceptedUserId?: Maybe<Scalars['Int']['output']>;
  companyDepartment?: Maybe<ClientOutput>;
  companyDepartmentId: Scalars['Int']['output'];
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  user?: Maybe<UserOutput>;
  userId: Scalars['Int']['output'];
  value: Scalars['Int']['output'];
};

export type ClientPotentialQueryUpdateInput = {
  accepted?: InputMaybe<Scalars['Boolean']['input']>;
  acceptedDate?: InputMaybe<Scalars['DateTime']['input']>;
  acceptedUserId?: InputMaybe<Scalars['Int']['input']>;
  companyDepartmentId?: InputMaybe<Scalars['Int']['input']>;
  id: Scalars['Int']['input'];
  value?: InputMaybe<Scalars['Int']['input']>;
};

export type ClientStatDayOutput = {
  __typename?: 'ClientStatDayOutput';
  accountsReceivable?: Maybe<Scalars['Float']['output']>;
  callCount?: Maybe<Scalars['Int']['output']>;
  callDuration?: Maybe<Scalars['Int']['output']>;
  cashInflow?: Maybe<Scalars['Float']['output']>;
  clientId: Scalars['Int']['output'];
  daysAccountsReceivable?: Maybe<Scalars['Int']['output']>;
  daysPastDue?: Maybe<Scalars['Int']['output']>;
  forthcomingReceivables?: Maybe<Scalars['Float']['output']>;
  hitCount?: Maybe<Scalars['Int']['output']>;
  hitSum?: Maybe<Scalars['Float']['output']>;
  hitsCount?: Maybe<Scalars['Int']['output']>;
  hitsMobile?: Maybe<Scalars['Int']['output']>;
  hitsNalCount?: Maybe<Scalars['Int']['output']>;
  hitsNalPrice?: Maybe<Scalars['Float']['output']>;
  hitsOrderedCount?: Maybe<Scalars['Int']['output']>;
  hitsOrderedSum?: Maybe<Scalars['Float']['output']>;
  hitsPrice?: Maybe<Scalars['Float']['output']>;
  hitsUniqCount?: Maybe<Scalars['Int']['output']>;
  hitsUniqNalCount?: Maybe<Scalars['Int']['output']>;
  hitsUniqNalPrice?: Maybe<Scalars['Float']['output']>;
  hitsUniqNalPriceFast?: Maybe<Scalars['Float']['output']>;
  hitsUniqPrice?: Maybe<Scalars['Float']['output']>;
  orderCount?: Maybe<Scalars['Int']['output']>;
  orderSum?: Maybe<Scalars['Float']['output']>;
  orderSumFast?: Maybe<Scalars['Float']['output']>;
  orderUniqNalPrice?: Maybe<Scalars['Float']['output']>;
  ordersCount?: Maybe<Scalars['Int']['output']>;
  ordersSum?: Maybe<Scalars['Float']['output']>;
  outstandingReceivables?: Maybe<Scalars['Float']['output']>;
  saleCostSum?: Maybe<Scalars['Float']['output']>;
  saleSum?: Maybe<Scalars['Float']['output']>;
  taskCntAuto?: Maybe<Scalars['Int']['output']>;
  taskCntDoneAuto?: Maybe<Scalars['Int']['output']>;
  taskCntDoneManual?: Maybe<Scalars['Int']['output']>;
  taskCntExpiredAuto?: Maybe<Scalars['Int']['output']>;
  taskCntExpiredManual?: Maybe<Scalars['Int']['output']>;
  taskCntManual?: Maybe<Scalars['Int']['output']>;
};

export type ClientStatFilterInput = {
  clientIds?: InputMaybe<Array<Scalars['Float']['input']>>;
  period?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CompanyFilterInput = {
  /** Filter by client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by department IDs */
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by company IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type CompanyOutput = {
  __typename?: 'CompanyOutput';
  active?: Maybe<Scalars['Boolean']['output']>;
  clients?: Maybe<Array<ClientOutput>>;
  code1c?: Maybe<Scalars['String']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  hasAccountEnabledAccess: Scalars['Boolean']['output'];
  hasAccountEnabledApi: Scalars['Boolean']['output'];
  id: Scalars['Int']['output'];
  loyaltyScope?: Maybe<Scalars['Float']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  ozonScope?: Maybe<Scalars['Float']['output']>;
};

export type CompanyPatchInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  code1c?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['Int']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
};

export type CompanyWizardCreateInput = {
  accountId?: InputMaybe<Scalars['Int']['input']>;
  clientType?: InputMaybe<Scalars['String']['input']>;
  companyName: Scalars['String']['input'];
  contactName?: InputMaybe<Scalars['String']['input']>;
  contractorFirstName?: InputMaybe<Scalars['String']['input']>;
  contractorLastName?: InputMaybe<Scalars['String']['input']>;
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  openSite?: InputMaybe<Scalars['Boolean']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  responsibleId?: InputMaybe<Scalars['Int']['input']>;
  selectedContractor?: InputMaybe<ContractorWizardInput>;
  sourceId?: InputMaybe<Scalars['Int']['input']>;
  typeServiceIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type ComplexProduct = {
  __typename?: 'ComplexProduct';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  isSource: Scalars['Boolean']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  qty: Scalars['Int']['output'];
  searchEnabled: Scalars['Boolean']['output'];
  stockType?: Maybe<StockType>;
};

export type ComplexReplace = {
  __typename?: 'ComplexReplace';
  description: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  images: Array<ComplexReplaceImage>;
  name: Scalars['String']['output'];
  products: ComplexReplaceProducts;
  userId: Scalars['Float']['output'];
};

export type ComplexReplaceImage = {
  __typename?: 'ComplexReplaceImage';
  description: Scalars['String']['output'];
  link: Scalars['String']['output'];
};

export type ComplexReplaceProducts = {
  __typename?: 'ComplexReplaceProducts';
  productsFrom: Array<ComplexProduct>;
  productsTo: Array<ComplexProduct>;
};

export type ComponentCreateInput = {
  /** Описание */
  desc?: InputMaybe<Scalars['String']['input']>;
  /** Ключ компонента (name) */
  name: Scalars['String']['input'];
  /** Название (лейбл) для отображения */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentFilterInput = {
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  moduleId?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentOutput = {
  __typename?: 'ComponentOutput';
  desc?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  moduleId: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  title?: Maybe<Scalars['String']['output']>;
};

export type ComponentRightModel = {
  __typename?: 'ComponentRightModel';
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
};

export type ComponentRoleRightsSaveInput = {
  /** ID компонентов, для которых должна быть связь (наличие записи = право) */
  componentIds: Array<Scalars['Int']['input']>;
  roleId: Scalars['Int']['input'];
};

export type ComponentUpdateInput = {
  /** Описание */
  desc?: InputMaybe<Scalars['String']['input']>;
  /** ID компонента для обновления */
  id: Scalars['Int']['input'];
  /** Ключ компонента (name) */
  name?: InputMaybe<Scalars['String']['input']>;
  /** Название (лейбл) для отображения */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type ComponentUserRightOutput = {
  __typename?: 'ComponentUserRightOutput';
  componentId: Scalars['Int']['output'];
};

export type ComponentUserRightsSaveInput = {
  /** ID компонентов, для которых должна быть связь (наличие записи = право) */
  componentIds: Array<Scalars['Int']['input']>;
  userId: Scalars['Int']['input'];
};

export type ContactCreateInput = {
  clientId: Scalars['Int']['input'];
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  phones?: InputMaybe<Array<ContactCreatePhoneInput>>;
  position?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
};

export type ContactCreatePhoneInput = {
  ext?: InputMaybe<Scalars['String']['input']>;
  phoneNumber?: InputMaybe<Scalars['String']['input']>;
};

export type ContactFilterInput = {
  /** Фильтр по ID контактов */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Фильтр по номеру телефона (точное совпадение) */
  phone?: InputMaybe<Scalars['String']['input']>;
};

export type ContactOutput = {
  __typename?: 'ContactOutput';
  client?: Maybe<ClientOutput>;
  enabled: Scalars['Boolean']['output'];
  id: Scalars['Int']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  phones?: Maybe<Array<ContactPhoneOutput>>;
  position?: Maybe<Scalars['String']['output']>;
  secondName?: Maybe<Scalars['String']['output']>;
};

export type ContactPhoneOutput = {
  __typename?: 'ContactPhoneOutput';
  ext?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  phoneNumber?: Maybe<Scalars['String']['output']>;
};

export type ContactUpdateInput = {
  clientId?: InputMaybe<Scalars['Int']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  id: Scalars['Int']['input'];
  lastName?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  phones?: InputMaybe<Array<ContactCreatePhoneInput>>;
  position?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
};

export type ContractorCreateInput = {
  /** Адрес (передаётся в 1С при создании через SOAP) */
  address?: InputMaybe<Scalars['String']['input']>;
  /** ID клиента для первичной привязки контрагента */
  clientId?: InputMaybe<Scalars['Int']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  inn?: InputMaybe<Scalars['String']['input']>;
  kpp?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
  uid1c?: InputMaybe<Scalars['String']['input']>;
};

export type ContractorLinkedClientOutput = {
  __typename?: 'ContractorLinkedClientOutput';
  /** Название компании клиента */
  companyName?: Maybe<Scalars['String']['output']>;
  /** ID клиента */
  id: Scalars['Int']['output'];
};

export type ContractorOutput = {
  __typename?: 'ContractorOutput';
  /** Адрес (из dadata или БД) */
  address?: Maybe<Scalars['String']['output']>;
  code1c?: Maybe<Scalars['String']['output']>;
  firstName?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['Int']['output']>;
  inn?: Maybe<Scalars['String']['output']>;
  kpp?: Maybe<Scalars['String']['output']>;
  lastName?: Maybe<Scalars['String']['output']>;
  linkedClients?: Maybe<Array<ContractorLinkedClientOutput>>;
  secondName?: Maybe<Scalars['String']['output']>;
  statusDebt?: Maybe<StatusDebtOutput>;
  /** ID статуса долга (для ResolveField statusDebt) */
  statusDebtId?: Maybe<Scalars['Int']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  type?: Maybe<ContractorTypeOutput>;
  typeId?: Maybe<Scalars['Int']['output']>;
  uid1c?: Maybe<Scalars['String']['output']>;
};

export type ContractorSearchFilterInput = {
  /** ID аккаунта: возвращать только контрагентов клиента этого аккаунта */
  accountId?: InputMaybe<Scalars['Int']['input']>;
  /** Использовать поиск через dadata API если ничего не найдено в БД */
  dadata?: InputMaybe<Scalars['Boolean']['input']>;
  /** Лимит количества результатов */
  limit?: InputMaybe<Scalars['Int']['input']>;
  /** Поисковый запрос (ИНН или название) */
  searchQuery?: InputMaybe<Scalars['String']['input']>;
};

export type ContractorTypeOutput = {
  __typename?: 'ContractorTypeOutput';
  id: Scalars['Int']['output'];
};

export type ContractorUpdateInput = {
  /** Адрес контрагента */
  address?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['Int']['input'];
  inn?: InputMaybe<Scalars['String']['input']>;
  kpp?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  secondName?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
  uid1c?: InputMaybe<Scalars['String']['input']>;
};

export type ContractorWizardInput = {
  /** Адрес контрагента (передаётся в 1С при создании через SOAP) */
  address?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['Int']['input']>;
  inn?: InputMaybe<Scalars['String']['input']>;
  kpp?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
};

export type ContractorWizardOutput = {
  __typename?: 'ContractorWizardOutput';
  /** Адрес контрагента (передаётся в 1С при создании через SOAP) */
  address?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id?: Maybe<Scalars['Int']['output']>;
  inn?: Maybe<Scalars['String']['output']>;
  kpp?: Maybe<Scalars['String']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  typeId?: Maybe<Scalars['Int']['output']>;
};

export type CreateOfferRequestInput = {
  accountId: Scalars['Int']['input'];
  title?: InputMaybe<Scalars['String']['input']>;
};

export type CreateOfferRequestItemInput = {
  hitId: Scalars['BigInt']['input'];
  offerRequestId: Scalars['Int']['input'];
  order?: InputMaybe<Scalars['Int']['input']>;
  productId: Scalars['BigInt']['input'];
  quantity: Scalars['Int']['input'];
};

export type CurrencyOutput = {
  __typename?: 'CurrencyOutput';
  code: Scalars['String']['output'];
  currencyCode: Scalars['Float']['output'];
  dt: Scalars['DateTime']['output'];
  name?: Maybe<Scalars['String']['output']>;
  rate: Scalars['Float']['output'];
};

export type DepartmentMapDirectionInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  airActive?: InputMaybe<Scalars['Boolean']['input']>;
  airPrice?: InputMaybe<Scalars['Int']['input']>;
  airTimeframe?: InputMaybe<Scalars['Int']['input']>;
  coef?: InputMaybe<Scalars['Float']['input']>;
  srok: Scalars['Int']['input'];
  toId: Scalars['Int']['input'];
};

export type DepartmentMapFilterInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  airActive?: InputMaybe<Scalars['Boolean']['input']>;
  fromId?: InputMaybe<Scalars['Int']['input']>;
  fromIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  toId?: InputMaybe<Scalars['Int']['input']>;
  toIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type DepartmentMapOutput = {
  __typename?: 'DepartmentMapOutput';
  active: Scalars['Boolean']['output'];
  airActive: Scalars['Boolean']['output'];
  airPrice?: Maybe<Scalars['Int']['output']>;
  airTimeframe?: Maybe<Scalars['Int']['output']>;
  coef: Scalars['Float']['output'];
  fromId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  srok: Scalars['Int']['output'];
  toId: Scalars['Int']['output'];
};

export type DepartmentMapSaveDirectionsInput = {
  directions: Array<DepartmentMapDirectionInput>;
  fromId: Scalars['Int']['input'];
};

export type DepartmentOutput = {
  __typename?: 'DepartmentOutput';
  address?: Maybe<Scalars['String']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  linkYaMap?: Maybe<Scalars['String']['output']>;
  linkYaNavi?: Maybe<Scalars['String']['output']>;
  map?: Maybe<Scalars['String']['output']>;
  shortName?: Maybe<Scalars['String']['output']>;
  telephone?: Maybe<Scalars['String']['output']>;
  timezone?: Maybe<Scalars['Int']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  warehouseCode?: Maybe<Scalars['String']['output']>;
  workTime?: Maybe<Scalars['String']['output']>;
};

export type DepartmentResponsibleCreateInput = {
  companyId: Scalars['Int']['input'];
  departmentId: Scalars['Int']['input'];
  responsibleId: Scalars['Int']['input'];
};

export type DiscountBrandCreateInput = {
  accountId: Scalars['Int']['input'];
  active: Scalars['Boolean']['input'];
  brandId: Scalars['Int']['input'];
  discountId: Scalars['Int']['input'];
  discountNewId?: InputMaybe<Scalars['Int']['input']>;
};

export type DiscountBrandItemInput = {
  active: Scalars['Boolean']['input'];
  brandId: Scalars['Int']['input'];
  discountId: Scalars['Int']['input'];
  discountNewId?: InputMaybe<Scalars['Int']['input']>;
  id?: InputMaybe<Scalars['Int']['input']>;
};

export type DiscountBrandOutput = {
  __typename?: 'DiscountBrandOutput';
  accountId: Scalars['Int']['output'];
  active: Scalars['Boolean']['output'];
  brandId: Scalars['Int']['output'];
  discountId: Scalars['Int']['output'];
  discountNewId?: Maybe<Scalars['Int']['output']>;
  id: Scalars['Int']['output'];
};

export type DiscountBrandUpdateInput = {
  accountId: Scalars['Int']['input'];
  items: Array<DiscountBrandItemInput>;
};

export type DiscountOutput = {
  __typename?: 'DiscountOutput';
  coef?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
  s?: Maybe<Scalars['Int']['output']>;
};

export type ExtApiTokenOutput = {
  __typename?: 'ExtApiTokenOutput';
  access: Scalars['String']['output'];
  secret: Scalars['String']['output'];
};

export type FileOutput = {
  __typename?: 'FileOutput';
  createdAt: Scalars['DateTime']['output'];
  filename: Scalars['String']['output'];
  filepath: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  mimeType: Scalars['String']['output'];
  saved: Scalars['Boolean']['output'];
  updatedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type GetCreditOutput = {
  __typename?: 'GetCreditOutput';
  /** Только реализации (Реализация товаров) — дебиторская задолженность */
  credits: Array<SettlementRowOutput>;
  /** Все операции (взаиморасчёты) по компании */
  settlements: Array<SettlementRowOutput>;
};

/** Поля для группировки отчетов */
export enum GroupBy {
  Author = 'AUTHOR',
  Brand = 'BRAND',
  Client = 'CLIENT',
  Day = 'DAY',
  Department = 'DEPARTMENT',
  Group = 'GROUP',
  Month = 'MONTH',
  Product = 'PRODUCT',
  Section = 'SECTION',
  Year = 'YEAR'
}

export type HitFilterInput = {
  /** Filter by Account IDs */
  accountIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Anchor hit ID. When provided, backend returns all hits of the same account for the anchor day (00:00-23:59). */
  anchorHitId?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Hit IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by manager: true = user is not null, false = user is null */
  isManager?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by Product IDs */
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export type HitFilterInputClientCtx = {
  /** Filter by Account IDs */
  accountIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Anchor hit ID. When provided, backend returns all hits of the same account for the anchor day (00:00-23:59). */
  anchorHitId?: InputMaybe<Scalars['Int']['input']>;
  /** Filter by Hit IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by manager: true = user is not null, false = user is null */
  isManager?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by Product IDs */
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export type HitOfferFilterInput = {
  /** Filter by Hit IDs */
  hitIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by HitOffer IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Offer IDs */
  offerIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type HitOfferOutput = {
  __typename?: 'HitOfferOutput';
  hit?: Maybe<HitOutput>;
  hitId: Scalars['BigInt']['output'];
  id: Scalars['BigInt']['output'];
  offer?: Maybe<OfferOutput>;
  offerId: Scalars['BigInt']['output'];
  price: Scalars['Float']['output'];
  rest?: Maybe<Scalars['Int']['output']>;
  srok?: Maybe<Scalars['Int']['output']>;
};

export type HitOutput = {
  __typename?: 'HitOutput';
  account?: Maybe<AccountOutput>;
  accountId: Scalars['Int']['output'];
  catalogLevel?: Maybe<CatalogLevelOutput>;
  catalogLevelId?: Maybe<Scalars['Int']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  inStock?: Maybe<Scalars['Boolean']['output']>;
  isInBasket?: Maybe<Scalars['Boolean']['output']>;
  isInOrder?: Maybe<Scalars['Boolean']['output']>;
  priceBestOffer?: Maybe<Scalars['String']['output']>;
  product?: Maybe<ProductOutput>;
  productId?: Maybe<Scalars['BigInt']['output']>;
  qtyBestOffer?: Maybe<Scalars['Int']['output']>;
  text?: Maybe<Scalars['String']['output']>;
  type?: Maybe<Scalars['Int']['output']>;
  user?: Maybe<UserOutput>;
  userId?: Maybe<Scalars['Int']['output']>;
};

export type ItemFilterInput = {
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Item IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by items in order (false: order is null, true: order is not null) */
  isInOrder?: InputMaybe<Scalars['Boolean']['input']>;
};

export type ItemModel = {
  __typename?: 'ItemModel';
  avia?: Maybe<Scalars['Boolean']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  /** Идентификатор hit (пробоя) для товара в корзине */
  hitId?: Maybe<Scalars['Float']['output']>;
  /** ID элемента корзины */
  id: Scalars['BigInt']['output'];
  isActual?: Maybe<Scalars['Boolean']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  /** ID продукта (offer/product) */
  productId?: Maybe<Scalars['BigInt']['output']>;
  quantity: Scalars['Float']['output'];
  sum?: Maybe<Scalars['Float']['output']>;
};

export type ItemOutput = {
  __typename?: 'ItemOutput';
  account?: Maybe<AccountOutput>;
  accountId?: Maybe<Scalars['Int']['output']>;
  avia?: Maybe<Scalars['Boolean']['output']>;
  basketId?: Maybe<Scalars['Int']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  hit?: Maybe<HitOutput>;
  hitId?: Maybe<Scalars['BigInt']['output']>;
  id: Scalars['BigInt']['output'];
  offer?: Maybe<OfferOutput>;
  offerId?: Maybe<Scalars['BigInt']['output']>;
  orderId?: Maybe<Scalars['Int']['output']>;
  price: Scalars['Float']['output'];
  qty?: Maybe<Scalars['Float']['output']>;
  statusId?: Maybe<Scalars['Int']['output']>;
};

export type Kit = {
  __typename?: 'Kit';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  items?: Maybe<Array<KitWithQnt>>;
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  stockType?: Maybe<StockType>;
};

export type KitWithQnt = {
  __typename?: 'KitWithQnt';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  qty: Scalars['Int']['output'];
  stockType?: Maybe<StockType>;
};

/** Сотрудник или команда секции */
export enum KpiPlanCorrectionMode {
  Employee = 'EMPLOYEE',
  Team = 'TEAM'
}

export type LoyaltyAccountCtx = {
  __typename?: 'LoyaltyAccountCtx';
  availablePoints: Scalars['Float']['output'];
  hasLoyalty: Scalars['Boolean']['output'];
};

export type LoyaltyBrandRateCreateNestedInput = {
  brandId: Scalars['Int']['input'];
  id?: InputMaybe<Scalars['ID']['input']>;
  rate: Scalars['Float']['input'];
};

export type LoyaltyBrandRateOutput = {
  __typename?: 'LoyaltyBrandRateOutput';
  brandId: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  loyaltyId: Scalars['Int']['output'];
  rate: Scalars['Float']['output'];
};

export type LoyaltyCreateInput = {
  brandRates?: InputMaybe<Array<LoyaltyBrandRateCreateNestedInput>>;
  companyId: Scalars['Int']['input'];
  enabled: Scalars['Boolean']['input'];
};

export type LoyaltyFilterInput = {
  companyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type LoyaltyOrderStatOutput = {
  __typename?: 'LoyaltyOrderStatOutput';
  basketProgramMinSum?: Maybe<Scalars['Float']['output']>;
  company?: Maybe<CompanyOutput>;
  companyId?: Maybe<Scalars['Int']['output']>;
  currentPrice: Scalars['Float']['output'];
  department?: Maybe<DepartmentOutput>;
  departmentId?: Maybe<Scalars['Int']['output']>;
  id: Scalars['Int']['output'];
  loyaltyProductParam?: Maybe<LoyaltyProductParamDto>;
  loyaltyProductParamId: Scalars['String']['output'];
  orderDateCreate: Scalars['DateTime']['output'];
  orderId: Scalars['Int']['output'];
  orderSumWirksam: Scalars['Float']['output'];
  price: Scalars['Float']['output'];
  qty: Scalars['Int']['output'];
  responsible?: Maybe<UserOutput>;
  responsibleId?: Maybe<Scalars['Int']['output']>;
  type: Scalars['Int']['output'];
};

export type LoyaltyOutput = {
  __typename?: 'LoyaltyOutput';
  brandRates?: Maybe<Array<LoyaltyBrandRateOutput>>;
  companyId: Scalars['Int']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['Int']['output'];
};

export type LoyaltyProductCreateInput = {
  basketProgram?: InputMaybe<Scalars['Boolean']['input']>;
  basketProgramMinSum?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  max?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  onOrder?: InputMaybe<Scalars['Boolean']['input']>;
  params?: InputMaybe<Array<LoyaltyProductParamItemInput>>;
  price: Scalars['Int']['input'];
  selfmade?: InputMaybe<Scalars['Boolean']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
};

export type LoyaltyProductImageOutput = {
  __typename?: 'LoyaltyProductImageOutput';
  blob?: Maybe<Scalars['String']['output']>;
  extension?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  path: Scalars['String']['output'];
};

export type LoyaltyProductOfferOutput = {
  __typename?: 'LoyaltyProductOfferOutput';
  departmentId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  price: Scalars['Float']['output'];
  qty: Scalars['Int']['output'];
  srok: Scalars['Int']['output'];
};

export type LoyaltyProductOutput = {
  __typename?: 'LoyaltyProductOutput';
  basketProgram: Scalars['Boolean']['output'];
  basketProgramMinSum?: Maybe<Scalars['Float']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  fileIds?: Maybe<Array<Scalars['Int']['output']>>;
  files?: Maybe<Array<FileOutput>>;
  id: Scalars['String']['output'];
  /** @deprecated Legacy field. Use fileIds/files from FileEntity instead. */
  images: Array<LoyaltyProductImageOutput>;
  max?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  onOrder?: Maybe<Scalars['Boolean']['output']>;
  price: Scalars['Float']['output'];
  products: Array<LoyaltyProductParamOutput>;
  selfmade: Scalars['Boolean']['output'];
  typeId?: Maybe<Scalars['Int']['output']>;
};

export type LoyaltyProductParamDto = {
  __typename?: 'LoyaltyProductParamDto';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  param?: Maybe<Scalars['String']['output']>;
};

export type LoyaltyProductParamItemInput = {
  /** Значение параметра (размер, цвет и т.д.) */
  paramValue?: InputMaybe<Scalars['String']['input']>;
  /** ID каталогового продукта (product) */
  productId: Scalars['BigInt']['input'];
};

export type LoyaltyProductParamOutput = {
  __typename?: 'LoyaltyProductParamOutput';
  brand: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  /** @deprecated Legacy field. Use parent loyalty product fileIds/files. */
  images: Array<LoyaltyProductImageOutput>;
  max?: Maybe<Scalars['Float']['output']>;
  name: Scalars['String']['output'];
  oem: Scalars['String']['output'];
  offers: Array<LoyaltyProductOfferOutput>;
  param?: Maybe<Scalars['String']['output']>;
  price: Scalars['Float']['output'];
  productId: Scalars['BigInt']['output'];
};

export type LoyaltyProductUpdateInput = {
  basketProgram?: InputMaybe<Scalars['Boolean']['input']>;
  basketProgramMinSum?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** ID продукта лояльности */
  id: Scalars['String']['input'];
  max?: InputMaybe<Scalars['Int']['input']>;
  name: Scalars['String']['input'];
  onOrder?: InputMaybe<Scalars['Boolean']['input']>;
  params?: InputMaybe<Array<LoyaltyProductParamItemInput>>;
  price: Scalars['Int']['input'];
  selfmade?: InputMaybe<Scalars['Boolean']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
};

export type LoyaltyReportStatDto = {
  __typename?: 'LoyaltyReportStatDto';
  article: Scalars['String']['output'];
  brand: Scalars['String']['output'];
  department_id: Scalars['Float']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['String']['output'];
  loayltyProductId: Scalars['String']['output'];
  name: Scalars['String']['output'];
  param: Scalars['String']['output'];
  price: Scalars['Float']['output'];
  priceWirksam?: Maybe<Scalars['Float']['output']>;
  qtyReserve: Scalars['Float']['output'];
  qtyReserveTransit: Scalars['Float']['output'];
  qtyTransit: Scalars['Float']['output'];
  rest: Scalars['Float']['output'];
  selfmade: Scalars['Boolean']['output'];
  stat: StatObjectDto;
  statRealIds: StatRealIdsObjectDto;
};

export type LoyaltyUpdateInput = {
  brandRates?: InputMaybe<Array<LoyaltyBrandRateCreateNestedInput>>;
  companyId?: InputMaybe<Scalars['Int']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  id: Scalars['Int']['input'];
};

/** Сводные kpiBase + kpiMetrics без привязки к одному менеджеру (команда / компания) */
export type ManagerKpiAggregatedReportOutput = {
  __typename?: 'ManagerKpiAggregatedReportOutput';
  kpiBase: ManagerKpiBaseOutput;
  kpiMetrics: ManagerKpiMetricsOutput;
};

/** Базовые показатели снимка менеджера: агрегаты в рублях и штуках, из которых строятся KPI-метрики */
export type ManagerKpiBaseOutput = {
  __typename?: 'ManagerKpiBaseOutput';
  callsCurrentBaseFactCount: Scalars['Int']['output'];
  callsCurrentBasePlanCount: Scalars['Int']['output'];
  callsNewClientsFactCount: Scalars['Int']['output'];
  callsNewClientsPlanCount?: Maybe<Scalars['Int']['output']>;
  clientInfoFillFactCount: Scalars['Int']['output'];
  clientInfoFillPlanCount: Scalars['Int']['output'];
  conversionKbCategoryAFactAmount: Scalars['Float']['output'];
  conversionKbCategoryAPlanAmount: Scalars['Float']['output'];
  conversionKbCategoryBFactAmount: Scalars['Float']['output'];
  conversionKbCategoryBPlanAmount: Scalars['Float']['output'];
  crmTaskHandlingFactCount: Scalars['Int']['output'];
  crmTaskHandlingPlanCount: Scalars['Int']['output'];
  fourMonthsPurchaseFactCount: Scalars['Int']['output'];
  fourMonthsPurchasePlanCount: Scalars['Int']['output'];
  kpiClientsWithOrderCount: Scalars['Int']['output'];
  kpiClientsWithPlanCount: Scalars['Int']['output'];
  kpiClientsWithPotentialCount: Scalars['Int']['output'];
  managedClientCount: Scalars['Int']['output'];
  managedPortfolioClientsAbcBreakdown: Scalars['String']['output'];
  managedPotentialSum: Scalars['Float']['output'];
  markupMonthlyFactAmount: Scalars['Float']['output'];
  markupMonthlyPlanAmount?: Maybe<Scalars['Float']['output']>;
  meetingsCurrentMonthAbcFactAbcBreakdown: Scalars['String']['output'];
  meetingsCurrentMonthAbcFactCount: Scalars['Int']['output'];
  meetingsCurrentMonthAbcPlanCount: Scalars['Int']['output'];
  meetingsYearToDateFactAbcBreakdown: Scalars['String']['output'];
  meetingsYearToDateFactCount: Scalars['Int']['output'];
  meetingsYearToDatePlanCount: Scalars['Int']['output'];
  portfolioClientsWithoutMeetingsAbcBreakdown: Scalars['String']['output'];
  portfolioClientsWithoutMeetingsYearToDateCount: Scalars['Int']['output'];
  potentialSalesCorrespondenceFactAmount: Scalars['Float']['output'];
  potentialSalesCorrespondencePlanAmount: Scalars['Float']['output'];
  receivablesCurrentAmount: Scalars['Float']['output'];
  receivablesMonthStartAmount: Scalars['Float']['output'];
  salesCatchUpTodayPlanAmount: Scalars['Float']['output'];
  salesDailyPlanAmount: Scalars['Float']['output'];
  salesFactTodayAmount: Scalars['Float']['output'];
  salesForecastAmount: Scalars['Float']['output'];
  salesMonthlyFactAmount: Scalars['Float']['output'];
  salesMonthlyPlanAmount?: Maybe<Scalars['Float']['output']>;
  stmSalesForecastAmount: Scalars['Float']['output'];
  stmSalesMonthlyFactAmount: Scalars['Float']['output'];
  stmSalesMonthlyPlanAmount?: Maybe<Scalars['Float']['output']>;
  workingKbCategoryAFactCount: Scalars['Int']['output'];
  workingKbCategoryAPlanCount: Scalars['Int']['output'];
  workingKbCategoryBFactCount: Scalars['Int']['output'];
  workingKbCategoryBPlanCount: Scalars['Int']['output'];
};

/** Верхняя полоса KPI-карточки stat-monitor */
export type ManagerKpiCardStripOutput = {
  __typename?: 'ManagerKpiCardStripOutput';
  /** Доля зелёного сегмента: факт/прогноз × 100 */
  barFactShareOfForecastPercent: Scalars['Float']['output'];
  /** Доля оранжевого сегмента: 100 − зелёный */
  barForecastRemainderPercent: Scalars['Float']['output'];
  /** Ширина всей полосы: прогноз/план × 100 */
  barForecastShareOfPlanPercent: Scalars['Float']['output'];
  clientsWithOrder: Scalars['Int']['output'];
  clientsWithPlan: Scalars['Int']['output'];
  clientsWithPotential: Scalars['Int']['output'];
  /** Поворот стрелки на шкале, градусы */
  gaugeNeedleDegrees: Scalars['Int']['output'];
  managedPotentialSum: Scalars['Float']['output'];
  /** % наценки к объёму продаж за месяц */
  marginToSalesPercent: Scalars['Int']['output'];
  /** % выполнения месячного плана продаж */
  monthPlanCompletionPercent: Scalars['Int']['output'];
  outstandingReceivablesCurrentAmount: Scalars['Float']['output'];
  /** Позиция стрелки ПДЗ на шкале (legacy-формула) */
  pdzArrowPercent: Scalars['Int']['output'];
  /** min(100, salesDailyPlanCompletionPercent) для полосы */
  salesDailyPlanBarWidthPercent: Scalars['Int']['output'];
  /** Факт за сегодня / дневной план × 100 */
  salesDailyPlanCompletionPercent: Scalars['Int']['output'];
  salesForecastAmount: Scalars['Float']['output'];
  salesMonthlyFactAmount: Scalars['Float']['output'];
  salesMonthlyPlanAmount: Scalars['Float']['output'];
  /** СТМ: доля зелёного сегмента: факт/прогноз × 100 */
  stmBarFactShareOfForecastPercent: Scalars['Float']['output'];
  /** СТМ: доля оранжевого сегмента: 100 − зелёный */
  stmBarForecastRemainderPercent: Scalars['Float']['output'];
  /** СТМ: ширина всей полосы: прогноз/план × 100 */
  stmBarForecastShareOfPlanPercent: Scalars['Float']['output'];
  /** СТМ: поворот стрелки на шкале, градусы */
  stmGaugeNeedleDegrees: Scalars['Int']['output'];
  /** % выполнения месячного плана продаж СТМ (Вирксам) */
  stmMonthPlanCompletionPercent: Scalars['Int']['output'];
  stmSalesForecastAmount: Scalars['Float']['output'];
  stmSalesMonthlyFactAmount: Scalars['Float']['output'];
  stmSalesMonthlyPlanAmount: Scalars['Float']['output'];
};

/** План, факт и нормы по одному показателю KPI-таблицы */
export type ManagerKpiMetricValuesOutput = {
  __typename?: 'ManagerKpiMetricValuesOutput';
  /** Доп. разбивка ABC в строку, если есть */
  factAbcBreakdown?: Maybe<Scalars['String']['output']>;
  /** Факт */
  factAmount: Scalars['Float']['output'];
  /** Прогноз факта: для счётчиков — экстраполяция по рабочим дням текущего месяца (как денежные метрики); встречи YTD — экстраполяция на конец года по рабочим дням года. Звонки по текущей КБ, звонки новым клиентам и рабочая КБ A/B: forecastFact ≤ план (число клиентов). Встречи в текущем месяце A/B/C: forecastFact ≤ клиентов A+B+C. Продажи новым и «4 месяца»: без верхнего cap (прогноз % может быть >100%). Иначе null. */
  forecastFact?: Maybe<Scalars['Float']['output']>;
  /** forecastFact/plan×100, округление до 1 знака; для большинства строк plan совпадает с planAmount. Исключение: встречи YTD — знаменатель годовой план (12×5 встреч), не YTD-план. Звонки КБ, звонки новым клиентам и рабочая КБ: не выше 100% при ненулевом плане (числитель уже capped по плану). Встречи месяца A/B/C: к месячному плану строки. null при отсутствии плана или прогноза. */
  forecastPercent?: Maybe<Scalars['Float']['output']>;
  /** норма/факт — обычно round(факт/план×100) к колонке «План»; ПДЗ — норма/план = целевые 5% от плана продаж, норма/факт = ПДЗ/денежный план×100; «без встреч YTD» — доля клиентов со встречей (охват), %. */
  normFactPercent?: Maybe<Scalars['Float']['output']>;
  /** Выполнение нормы (null если норма/факт не считается) */
  normMet?: Maybe<Scalars['Boolean']['output']>;
  /** норма/план — пороговый % */
  normPlanPercent: Scalars['Float']['output'];
  /** План (руб. или шт.; null если нет) */
  planAmount?: Maybe<Scalars['Float']['output']>;
};

/** Набор KPI-метрик для таблицы план-факт */
export type ManagerKpiMetricsOutput = {
  __typename?: 'ManagerKpiMetricsOutput';
  callQuality: ManagerKpiMetricValuesOutput;
  callsCurrentBase: ManagerKpiMetricValuesOutput;
  callsNewClients: ManagerKpiMetricValuesOutput;
  clientCardFill: ManagerKpiMetricValuesOutput;
  conversionKbCategoryA: ManagerKpiMetricValuesOutput;
  conversionKbCategoryB: ManagerKpiMetricValuesOutput;
  crmTaskHandling: ManagerKpiMetricValuesOutput;
  fourMonthPurchasing: ManagerKpiMetricValuesOutput;
  markupMonthly: ManagerKpiMetricValuesOutput;
  meetingsCurrentMonthAbc: ManagerKpiMetricValuesOutput;
  meetingsYearToDate: ManagerKpiMetricValuesOutput;
  portfolioClientsWithoutMeetings: ManagerKpiMetricValuesOutput;
  potentialVsSales: ManagerKpiMetricValuesOutput;
  receivablesVsSales: ManagerKpiMetricValuesOutput;
  salesCatchUpVsPlanDay: ManagerKpiMetricValuesOutput;
  salesDailyVsPlanDay: ManagerKpiMetricValuesOutput;
  salesMonthly: ManagerKpiMetricValuesOutput;
  salesNewClients: ManagerKpiMetricValuesOutput;
  stmSalesMonthly: ManagerKpiMetricValuesOutput;
  workingKbCategoryA: ManagerKpiMetricValuesOutput;
  workingKbCategoryB: ManagerKpiMetricValuesOutput;
};

export type ManagerKpiMonthlySalesPointOutput = {
  __typename?: 'ManagerKpiMonthlySalesPointOutput';
  /** Первое число месяца в формате ISO date (YYYY-MM-DD) */
  month: Scalars['String']['output'];
  sum: Scalars['Float']['output'];
};

/** Компания: год / текущий месяц KPI / помесячные продажи YTD */
export type ManagerKpiNewCompanyBlockOutput = {
  __typename?: 'ManagerKpiNewCompanyBlockOutput';
  /** Агрегат KPI по менеджерам отчёта за текущий месяц */
  currentMonth: ManagerKpiAggregatedReportOutput;
  /** Продажи по месяцам с начала года (все реализации компании, как годовой факт в PlanReport) */
  monthly: Array<ManagerKpiMonthlySalesPointOutput>;
  yearly: ManagerKpiYearlySalesPlanOutput;
  /** Годовой план/факт/прогноз по ТМ (Wirksam): план как доля от общего годового плана компании, факт YTD по бренду Wirksam */
  yearlyWirksam: ManagerKpiYearlySalesPlanOutput;
};

export type ManagerKpiNewSectionOutput = {
  __typename?: 'ManagerKpiNewSectionOutput';
  /** Агрегация KPI команды секции за текущий месяц */
  currentMonth: ManagerKpiAggregatedReportOutput;
  headUser?: Maybe<UserOutput>;
  /** Продажи по месяцам YTD; авторы — те же, что в годовом факте секции (группа плана дивизиона) */
  monthly: Array<ManagerKpiMonthlySalesPointOutput>;
  sectionId: Scalars['Int']['output'];
  sectionTitle: Scalars['String']['output'];
  users: Array<ManagerKpiNewSectionUserOutput>;
  yearly: ManagerKpiYearlySalesPlanOutput;
  /** Годовой план/факт/прогноз ТМ (Wirksam) по дивизиону: план как доля строки годового плана, факт YTD Wirksam по тем же авторам, что общий год */
  yearlyWirksam: ManagerKpiYearlySalesPlanOutput;
};

export type ManagerKpiNewSectionUserOutput = {
  __typename?: 'ManagerKpiNewSectionUserOutput';
  /** KPI менеджера за текущий месяц (без полного снимка) */
  currentMonth: ManagerKpiAggregatedReportOutput;
  user: UserOutput;
};

export type ManagerKpiNewTeamReportOutput = {
  __typename?: 'ManagerKpiNewTeamReportOutput';
  company: ManagerKpiNewCompanyBlockOutput;
  /** Рабочие дни месяца и года на дату отчёта (прошло / осталось) */
  reportWorkDays: ManagerKpiReportWorkDaysOutput;
  sections: Array<ManagerKpiNewSectionOutput>;
};

/** Строка месяца: траектория, факт, утверждённый и рекомендуемый план */
export type ManagerKpiPlanCorrectionMonthRowOutput = {
  __typename?: 'ManagerKpiPlanCorrectionMonthRowOutput';
  approvedMonthlyPlan: Scalars['Float']['output'];
  cumulativeFactSales: Scalars['Float']['output'];
  /** Только для прошедших и текущего месяца; для будущих — null */
  cumulativeGapVsTrajectory?: Maybe<Scalars['Float']['output']>;
  cumulativeTrajectoryTarget: Scalars['Float']['output'];
  factSales: Scalars['Float']['output'];
  /** Прошедшие и текущий месяц отчёта (план зафиксирован); только после текущего — зона перераспределённых рекомендаций */
  isFixed: Scalars['Boolean']['output'];
  monthIndex0: Scalars['Int']['output'];
  /** Ключ месяца вида YYYY-MM */
  monthKey: Scalars['String']['output'];
  monthlyTrajectoryTarget: Scalars['Float']['output'];
  /** Только для mode=TEAM; для сотрудника — null */
  perUserRecommendedMonthlyPlan?: Maybe<Array<ManagerKpiPlanCorrectionPerUserAmountOutput>>;
  recommendedDailyPlan: Scalars['Float']['output'];
  recommendedMonthlyPlan: Scalars['Float']['output'];
  workDaysInMonth: Scalars['Int']['output'];
};

/** Рекомендуемый месячный план по сотруднику (режим команды) */
export type ManagerKpiPlanCorrectionPerUserAmountOutput = {
  __typename?: 'ManagerKpiPlanCorrectionPerUserAmountOutput';
  amount: Scalars['Float']['output'];
  userId: Scalars['Int']['output'];
};

/** Параметры запроса рекомендаций по коррекции месячных планов. EMPLOYEE: обязательны userId и sectionId (годовой план дивизиона и доля в команде). TEAM: обязателен sectionId. */
export type ManagerKpiPlanCorrectionRecommendationsInput = {
  mode: KpiPlanCorrectionMode;
  /** Обязателен при mode=TEAM; при EMPLOYEE — секция для годового плана и суммы fixed команды */
  sectionId?: InputMaybe<Scalars['Int']['input']>;
  /** Обязателен при mode=EMPLOYEE */
  userId?: InputMaybe<Scalars['Int']['input']>;
  /** Календарный год отчёта; допустимы год ±1 от текущего на сервере (локальный TZ). */
  year: Scalars['Int']['input'];
};

export type ManagerKpiPlanCorrectionRecommendationsOutput = {
  __typename?: 'ManagerKpiPlanCorrectionRecommendationsOutput';
  /** Индекс текущего календарного месяца 0..11 на сервере (локальное время); месяцы [0, currentMonthIndex0) считаются зафиксированными для перераспределения. Для прошлого года — 12, для будущего — 0. */
  currentMonthIndex0: Scalars['Int']['output'];
  rows: Array<ManagerKpiPlanCorrectionMonthRowOutput>;
  /** Сумма рабочих дней по производственному календарю РФ за год */
  workDaysInYear: Scalars['Int']['output'];
  /** Год отчёта */
  year: Scalars['Int']['output'];
  /** Использованный годовой ориентир (сотрудник: после resolveEmployeeYearlyTarget; команда: план дивизиона) */
  yearlyTargetUsed: Scalars['Float']['output'];
};

export type ManagerKpiReportWorkDaysOutput = {
  __typename?: 'ManagerKpiReportWorkDaysOutput';
  month: ManagerKpiWorkDaysCountOutput;
  year: ManagerKpiWorkDaysCountOutput;
};

/** Пара «прошло / осталось» по рабочим дням (производственный календарь) */
export type ManagerKpiWorkDaysCountOutput = {
  __typename?: 'ManagerKpiWorkDaysCountOutput';
  passed: Scalars['Int']['output'];
  remaining: Scalars['Int']['output'];
};

/** Годовые продажи: план (сумма месячных), факт YTD, прогноз на конец года по рабочим дням */
export type ManagerKpiYearlySalesPlanOutput = {
  __typename?: 'ManagerKpiYearlySalesPlanOutput';
  executionPercent?: Maybe<Scalars['Float']['output']>;
  factAmount: Scalars['Float']['output'];
  forecastAmount: Scalars['Float']['output'];
  /** Прогноз к году относительно плана, % */
  forecastPercent?: Maybe<Scalars['Float']['output']>;
  /** Сумма месячных планов за год; null если 0 / нет плана */
  planAmount?: Maybe<Scalars['Float']['output']>;
};

/** Опционально userIds: тот же UserRepository.filter с roleIds 34/35 + active + ids. Без filter — все активные с этими ролями. */
export type ManagerReportFilterInput = {
  /** Сузить список до этих id (вместе с фильтром по ролям 34/35 в UserRepository) */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

/** Снимок менеджера: базовые показатели (kpiBase), строки KPI-таблицы (kpiMetrics), готовая верхняя полоса (kpiCardStrip) */
export type ManagerSalesPlanSnapshotOutput = {
  __typename?: 'ManagerSalesPlanSnapshotOutput';
  /** Сырые показатели, на основе которых считаются метрики и полоса */
  kpiBase: ManagerKpiBaseOutput;
  /** Производные от kpiBase для верхней полосы карточки (проценты, углы, сегменты) — без дубля всех полей снимка */
  kpiCardStrip: ManagerKpiCardStripOutput;
  /** Строки KPI-таблицы: план, факт, норма/план, норма/факт, normMet */
  kpiMetrics: ManagerKpiMetricsOutput;
  /** Пользователь (менеджер), по которому строка отчёта */
  manager: UserOutput;
  /** ID пользователя-менеджера (строка отчёта) */
  userId: Scalars['Int']['output'];
};

export type MeetingCreateInput = {
  addressId: Scalars['String']['input'];
  aggregate?: InputMaybe<Scalars['Int']['input']>;
  aggregateId?: InputMaybe<Scalars['Int']['input']>;
  clientId: Scalars['Int']['input'];
  date: Scalars['String']['input'];
  dateCreate: Scalars['DateTime']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  potential?: InputMaybe<Scalars['Int']['input']>;
  text1?: InputMaybe<Scalars['String']['input']>;
  text2?: InputMaybe<Scalars['String']['input']>;
  text3?: InputMaybe<Scalars['String']['input']>;
  wirksam?: InputMaybe<Scalars['Int']['input']>;
};

export type MeetingFilterInput = {
  /** Filter by Address IDs */
  addressIds?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by date */
  date?: InputMaybe<Scalars['String']['input']>;
  /** Filter by File IDs */
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Meeting IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by User IDs */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type MeetingOutput = {
  __typename?: 'MeetingOutput';
  address?: Maybe<AddressOutput>;
  addressId: Scalars['String']['output'];
  aggregate?: Maybe<Scalars['Int']['output']>;
  aggregateId?: Maybe<Scalars['Int']['output']>;
  client?: Maybe<ClientOutput>;
  clientId: Scalars['Int']['output'];
  date: Scalars['String']['output'];
  dateCreate: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  fileIds?: Maybe<Array<Scalars['Int']['output']>>;
  files?: Maybe<Array<FileOutput>>;
  id: Scalars['ID']['output'];
  potential?: Maybe<Scalars['Int']['output']>;
  text1?: Maybe<Scalars['String']['output']>;
  text2?: Maybe<Scalars['String']['output']>;
  text3?: Maybe<Scalars['String']['output']>;
  user?: Maybe<UserOutput>;
  userId: Scalars['Int']['output'];
  wirksam?: Maybe<Scalars['Int']['output']>;
};

export type MeetingUpdateInput = {
  addressId?: InputMaybe<Scalars['String']['input']>;
  aggregate?: InputMaybe<Scalars['Int']['input']>;
  aggregateId?: InputMaybe<Scalars['Int']['input']>;
  clientId?: InputMaybe<Scalars['Int']['input']>;
  date?: InputMaybe<Scalars['String']['input']>;
  dateCreate?: InputMaybe<Scalars['DateTime']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  id: Scalars['ID']['input'];
  potential?: InputMaybe<Scalars['Int']['input']>;
  text1?: InputMaybe<Scalars['String']['input']>;
  text2?: InputMaybe<Scalars['String']['input']>;
  text3?: InputMaybe<Scalars['String']['input']>;
  wirksam?: InputMaybe<Scalars['Int']['input']>;
};

export type MinOrderSumOptionOutput = {
  __typename?: 'MinOrderSumOptionOutput';
  id: Scalars['Int']['output'];
  label: Scalars['String']['output'];
};

export type MoveAccountToClientOutput = {
  __typename?: 'MoveAccountToClientOutput';
  accountId: Scalars['Int']['output'];
  clientId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
};

export type MoveAddressToClientOutput = {
  __typename?: 'MoveAddressToClientOutput';
  addressId: Scalars['Int']['output'];
  clientId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
};

export type MoveContactToClientOutput = {
  __typename?: 'MoveContactToClientOutput';
  clientId: Scalars['Int']['output'];
  contactId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
};

export type MoveContractorToClientOutput = {
  __typename?: 'MoveContractorToClientOutput';
  /** ID клиента */
  clientId: Scalars['Int']['output'];
  /** ID контрагента */
  contractorId: Scalars['Int']['output'];
  /** ID связи контрагента с клиентом */
  id: Scalars['Int']['output'];
};

export type MultiplicitySaleTemplateOutput = {
  __typename?: 'MultiplicitySaleTemplateOutput';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  addItemToBasket: Scalars['Boolean']['output'];
  addOfferRequestItem: OfferRequestItemOutput;
  /** Новый заказ: accountId, опционально comment, lines { offerId, qty, price (с фронта) }. Существующие заказы не изменяются. */
  adminOrderCreateFromLines: OrderOutput;
  basketAddItem: ItemModel;
  basketDelete: Scalars['Boolean']['output'];
  basketRemoveItem: Scalars['Boolean']['output'];
  basketUpdateItem?: Maybe<ItemModel>;
  callUpdate: CallOutput;
  /** Отмена заявки аккаунтом-владельцем (в т.ч. при выборе аккаунта клиента в запросе), если статус допускает отмену. */
  cancelRefundRequest: RefundRequestOutput;
  /** Смена статуса заявки менеджером. */
  changeRefundRequestStatus: RefundRequestOutput;
  companyWizardCreate: CompanyOutput;
  createAccount: AccountOutput;
  createAddress: AddressOutput;
  createBasket: BasketModel;
  createClientAnalys: ClientAnalysOutput;
  createClientPotentialQuery: ClientPotentialQueryOutput;
  createComponentForModule5: ComponentOutput;
  createContact: ContactOutput;
  createContractor: ContractorOutput;
  createDepartmentWithResponsible: Scalars['Boolean']['output'];
  createDiscountBrand: DiscountBrandOutput;
  createLoyalty: LoyaltyOutput;
  /** Создание продукта лояльности (сувенира). Без работы с изображениями. */
  createLoyaltyProduct: LoyaltyProductOutput;
  createMeeting: MeetingOutput;
  createOfferRequest: OfferRequestOutput;
  createOrder: Order;
  createOzon: OzonOutput;
  /** Создать ручную бонусную операцию для участника (bonus_person_reward) */
  createOzonBonus: OzonBonusHistory;
  createPricelist: PriceListOutput;
  createPricelistIn1C: PriceListOutput;
  createRefundBrandResponsible: RefundBrandResponsibleOutput;
  /** Создание черновика заявки на возврат без обязательной загрузки файлов и без initial chat messages. */
  createRefundRequest: RefundRequestCreateOutput;
  createRoleForModule5: RoleOutput;
  createTask: TaskOutput;
  createTaskComment: TaskCommentOutput;
  createTasksForClients: Array<TaskOutput>;
  createUser: UserOutput;
  deleteClientPotentialQuery: Scalars['Boolean']['output'];
  deleteLoyalty: Scalars['Boolean']['output'];
  deleteMeeting: Scalars['Boolean']['output'];
  deleteOfferRequest: Scalars['Boolean']['output'];
  deleteOzon: Scalars['Boolean']['output'];
  deleteOzonBrandRate: Scalars['Boolean']['output'];
  deleteOzonDepartment: Scalars['Boolean']['output'];
  deleteRefundBrandResponsible: Scalars['Boolean']['output'];
  deleteRefundDocument: Scalars['Boolean']['output'];
  deleteTableState: Scalars['Boolean']['output'];
  deleteTask: Scalars['Boolean']['output'];
  deleteUser: Scalars['Boolean']['output'];
  enqueuePricelistForceLatestAutoloadEmail: PricelistForceLatestAutoloadEmailPayload;
  /** Генерация документов по сохранённой заявке. */
  generateRefundDocumentsByRequestId: RefundRequestGenerateDocumentOutput;
  invalidateSessions: Scalars['Boolean']['output'];
  markRefundRequestChatAsRead: Scalars['Boolean']['output'];
  moveAccountToClient: MoveAccountToClientOutput;
  moveAddressToClient: MoveAddressToClientOutput;
  moveContactToClient: MoveContactToClientOutput;
  moveContractorToClient: MoveContractorToClientOutput;
  orderCreate: Order;
  patchAccount: AccountOutput;
  patchClient: ClientOutput;
  patchCompany: CompanyOutput;
  /** Создать новую пару ключей внешнего API: старые isApi-токены аккаунта удаляются. Только при apiEnabled. */
  regenerateExtApiToken: ExtApiTokenOutput;
  removeOfferRequestItem: Scalars['Boolean']['output'];
  /** Повторная обработка загрузки прайс-листа (добавляет задачу в очередь Bull) */
  retryPriceListUpload: RetryPriceListUploadResult;
  saveDepartmentMapDirections: Array<DepartmentMapOutput>;
  savePartnerPeriodMapDirections: Array<PartnerPeriodMapOutput>;
  saveRoleComponentRights: Array<ComponentUserRightOutput>;
  saveStoRepairJob: StoRepairJobOutput;
  saveStoRepairJobs: Array<StoRepairJobOutput>;
  saveTableState: UserTableFilterOutput;
  saveUserComponentRights: Array<ComponentUserRightOutput>;
  sendOfferRequestMessage: Scalars['String']['output'];
  sendRefundRequestChatMessage: RefundRequestChatMessageOutput;
  /** Отправка черновика на рассмотрение: проверка вложений, публикация в чат, смена статуса. Доступно аккаунту-владельцу заявки (в т.ч. при выборе аккаунта клиента в запросе). */
  submitRefundRequest: RefundRequestOutput;
  updateAddress: AddressOutput;
  updateClientPotentialQuery: ClientPotentialQueryOutput;
  updateComponent: ComponentOutput;
  updateContact: ContactOutput;
  updateContractor: ContractorOutput;
  updateDiscountBrands: Array<DiscountBrandOutput>;
  updateLoyalty: LoyaltyOutput;
  /** Обновление продукта лояльности. Без работы с изображениями. */
  updateLoyaltyProduct: LoyaltyProductOutput;
  updateMeeting: MeetingOutput;
  updateOfferRequest: OfferRequestOutput;
  updateOfferRequestItem: OfferRequestItemOutput;
  updateOzon: OzonOutput;
  updateOzonBrandRate: OzonBrandRateOutput;
  updateOzonDepartment: OzonDepartmentOutput;
  updatePricelist: PriceListOutput;
  updateRefundBrandResponsible: RefundBrandResponsibleOutput;
  updateTask: TaskOutput;
  updateUser: UserOutput;
};


export type MutationAddItemToBasketArgs = {
  avia?: InputMaybe<Scalars['Boolean']['input']>;
  basketId: Scalars['Float']['input'];
  hitId: Scalars['Float']['input'];
  ignoreMultyQty?: InputMaybe<Scalars['Boolean']['input']>;
  offerId: Scalars['Float']['input'];
  price: Scalars['Float']['input'];
  qty: Scalars['Float']['input'];
};


export type MutationAddOfferRequestItemArgs = {
  input: CreateOfferRequestItemInput;
};


export type MutationAdminOrderCreateFromLinesArgs = {
  input: AdminOrderCreateFromLinesInput;
};


export type MutationBasketAddItemArgs = {
  avia?: InputMaybe<Scalars['Boolean']['input']>;
  basketId: Scalars['Float']['input'];
  hitId: Scalars['Float']['input'];
  ignoreMultyQty?: InputMaybe<Scalars['Boolean']['input']>;
  offerId: Scalars['Float']['input'];
  price: Scalars['Float']['input'];
  qty: Scalars['Float']['input'];
};


export type MutationBasketDeleteArgs = {
  basketId: Scalars['Float']['input'];
};


export type MutationBasketRemoveItemArgs = {
  basketId: Scalars['Float']['input'];
  offerId: Scalars['Float']['input'];
};


export type MutationBasketUpdateItemArgs = {
  avia?: InputMaybe<Scalars['Boolean']['input']>;
  itemId: Scalars['Float']['input'];
  price: Scalars['Float']['input'];
  qty: Scalars['Float']['input'];
};


export type MutationCallUpdateArgs = {
  input: CallUpdateInput;
};


export type MutationCancelRefundRequestArgs = {
  refundRequestId: Scalars['RefundRequestId']['input'];
};


export type MutationChangeRefundRequestStatusArgs = {
  deliverToWarehouse?: InputMaybe<Scalars['Boolean']['input']>;
  refundRequestId: Scalars['RefundRequestId']['input'];
  statusId: Scalars['Int']['input'];
};


export type MutationCompanyWizardCreateArgs = {
  input: CompanyWizardCreateInput;
};


export type MutationCreateAccountArgs = {
  input: AccountCreateInput;
};


export type MutationCreateAddressArgs = {
  input: AddressCreateInput;
};


export type MutationCreateBasketArgs = {
  title: Scalars['String']['input'];
  visible: Scalars['Boolean']['input'];
};


export type MutationCreateClientAnalysArgs = {
  input: ClientAnalysCreateInput;
};


export type MutationCreateClientPotentialQueryArgs = {
  input: ClientPotentialQueryCreateInput;
};


export type MutationCreateComponentForModule5Args = {
  input: ComponentCreateInput;
};


export type MutationCreateContactArgs = {
  input: ContactCreateInput;
};


export type MutationCreateContractorArgs = {
  input: ContractorCreateInput;
};


export type MutationCreateDepartmentWithResponsibleArgs = {
  input: DepartmentResponsibleCreateInput;
};


export type MutationCreateDiscountBrandArgs = {
  input: DiscountBrandCreateInput;
};


export type MutationCreateLoyaltyArgs = {
  input: LoyaltyCreateInput;
};


export type MutationCreateLoyaltyProductArgs = {
  input: LoyaltyProductCreateInput;
};


export type MutationCreateMeetingArgs = {
  input: MeetingCreateInput;
};


export type MutationCreateOfferRequestArgs = {
  input: CreateOfferRequestInput;
};


export type MutationCreateOrderArgs = {
  basketId: Scalars['Int']['input'];
  comment?: InputMaybe<Scalars['String']['input']>;
  offerRequestId?: InputMaybe<Scalars['Int']['input']>;
};


export type MutationCreateOzonArgs = {
  input: OzonCreateInput;
};


export type MutationCreateOzonBonusArgs = {
  bonusPersonId: Scalars['Int']['input'];
  notifyBySms?: InputMaybe<Scalars['Boolean']['input']>;
  points: Scalars['Int']['input'];
  reason: Scalars['String']['input'];
};


export type MutationCreatePricelistArgs = {
  input: PricelistCreateInput;
};


export type MutationCreatePricelistIn1CArgs = {
  id: Scalars['Int']['input'];
};


export type MutationCreateRefundBrandResponsibleArgs = {
  input: RefundBrandResponsibleCreateInput;
};


export type MutationCreateRefundRequestArgs = {
  input: RefundRequestCreateInput;
};


export type MutationCreateRoleForModule5Args = {
  input: RoleCreateInput;
};


export type MutationCreateTaskArgs = {
  input: TaskCreateInput;
};


export type MutationCreateTaskCommentArgs = {
  taskId: Scalars['String']['input'];
  text: Scalars['String']['input'];
};


export type MutationCreateTasksForClientsArgs = {
  input: TaskCreateForClientsInput;
};


export type MutationCreateUserArgs = {
  input: UserCreateInput;
};


export type MutationDeleteClientPotentialQueryArgs = {
  id: Scalars['Float']['input'];
};


export type MutationDeleteLoyaltyArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteMeetingArgs = {
  id: Scalars['Float']['input'];
};


export type MutationDeleteOfferRequestArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteOzonArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteOzonBrandRateArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteOzonDepartmentArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteRefundBrandResponsibleArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteRefundDocumentArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteTableStateArgs = {
  id: Scalars['Int']['input'];
};


export type MutationDeleteTaskArgs = {
  id: Scalars['String']['input'];
};


export type MutationDeleteUserArgs = {
  id: Scalars['Int']['input'];
};


export type MutationEnqueuePricelistForceLatestAutoloadEmailArgs = {
  priceListId: Scalars['Int']['input'];
};


export type MutationGenerateRefundDocumentsByRequestIdArgs = {
  refundRequestId: Scalars['RefundRequestId']['input'];
};


export type MutationInvalidateSessionsArgs = {
  sessionIds: Array<Scalars['Int']['input']>;
};


export type MutationMarkRefundRequestChatAsReadArgs = {
  input: RefundRequestChatReadInput;
};


export type MutationMoveAccountToClientArgs = {
  accountId: Scalars['Int']['input'];
  clientId: Scalars['Int']['input'];
};


export type MutationMoveAddressToClientArgs = {
  addressId: Scalars['Int']['input'];
  clientId: Scalars['Int']['input'];
};


export type MutationMoveContactToClientArgs = {
  clientId: Scalars['Int']['input'];
  contactId: Scalars['Int']['input'];
};


export type MutationMoveContractorToClientArgs = {
  clientId: Scalars['Int']['input'];
  contractorId: Scalars['Int']['input'];
};


export type MutationOrderCreateArgs = {
  basketId: Scalars['Float']['input'];
  comment?: InputMaybe<Scalars['String']['input']>;
};


export type MutationPatchAccountArgs = {
  input: AccountPatchInput;
};


export type MutationPatchClientArgs = {
  input: ClientPatchInput;
};


export type MutationPatchCompanyArgs = {
  input: CompanyPatchInput;
};


export type MutationRemoveOfferRequestItemArgs = {
  id: Scalars['Int']['input'];
};


export type MutationRetryPriceListUploadArgs = {
  uploadId: Scalars['Int']['input'];
};


export type MutationSaveDepartmentMapDirectionsArgs = {
  input: DepartmentMapSaveDirectionsInput;
};


export type MutationSavePartnerPeriodMapDirectionsArgs = {
  input: PartnerPeriodMapSaveDirectionsInput;
};


export type MutationSaveRoleComponentRightsArgs = {
  input: ComponentRoleRightsSaveInput;
};


export type MutationSaveStoRepairJobArgs = {
  input: StoRepairJobSaveInput;
};


export type MutationSaveStoRepairJobsArgs = {
  input: Array<StoRepairJobSaveInput>;
};


export type MutationSaveTableStateArgs = {
  input: UserTableFilterCreateInput;
};


export type MutationSaveUserComponentRightsArgs = {
  input: ComponentUserRightsSaveInput;
};


export type MutationSendOfferRequestMessageArgs = {
  input: SendOfferRequestMessageInput;
};


export type MutationSendRefundRequestChatMessageArgs = {
  input: RefundRequestChatMessageSendInput;
};


export type MutationSubmitRefundRequestArgs = {
  input: RefundRequestSubmitInput;
};


export type MutationUpdateAddressArgs = {
  input: AddressUpdateInput;
};


export type MutationUpdateClientPotentialQueryArgs = {
  input: ClientPotentialQueryUpdateInput;
};


export type MutationUpdateComponentArgs = {
  input: ComponentUpdateInput;
};


export type MutationUpdateContactArgs = {
  input: ContactUpdateInput;
};


export type MutationUpdateContractorArgs = {
  input: ContractorUpdateInput;
};


export type MutationUpdateDiscountBrandsArgs = {
  input: DiscountBrandUpdateInput;
};


export type MutationUpdateLoyaltyArgs = {
  input: LoyaltyUpdateInput;
};


export type MutationUpdateLoyaltyProductArgs = {
  input: LoyaltyProductUpdateInput;
};


export type MutationUpdateMeetingArgs = {
  input: MeetingUpdateInput;
};


export type MutationUpdateOfferRequestArgs = {
  id: Scalars['Int']['input'];
  input: UpdateOfferRequestInput;
};


export type MutationUpdateOfferRequestItemArgs = {
  id: Scalars['Int']['input'];
  input: UpdateOfferRequestItemInput;
};


export type MutationUpdateOzonArgs = {
  input: OzonUpdateInput;
};


export type MutationUpdateOzonBrandRateArgs = {
  input: OzonBrandRateUpdateInput;
};


export type MutationUpdateOzonDepartmentArgs = {
  input: OzonDepartmentUpdateInput;
};


export type MutationUpdatePricelistArgs = {
  input: PriceListUpdateInput;
};


export type MutationUpdateRefundBrandResponsibleArgs = {
  input: RefundBrandResponsibleUpdateInput;
};


export type MutationUpdateTaskArgs = {
  input: TaskUpdateInput;
};


export type MutationUpdateUserArgs = {
  input: UserUpdateInput;
};

export type OfferCalculated = {
  __typename?: 'OfferCalculated';
  /** Информация о товаре в корзине пользователя (если есть) */
  basketItem?: Maybe<ItemModel>;
  /** Код бренда товара */
  brand: Scalars['String']['output'];
  /** Идентификатор кросс-группы товара (для аналогов) */
  crossGroupId?: Maybe<Scalars['Float']['output']>;
  /** Информация о сроках и стоимости доставки */
  delivery: OfferCalculatedDelivery;
  /** Габариты товара (из карточки продукта, product.dimensions) */
  dimensions?: Maybe<OfferCalculatedDimensions>;
  /** Идентификатор пробоя если есть */
  hitId?: Maybe<Scalars['Float']['output']>;
  /** Идентификатор оффера (предложения) */
  id: Scalars['Float']['output'];
  inCatalogs?: Maybe<Scalars['Boolean']['output']>;
  /** Признак, что товар доступен к продаже (актуален, есть в наличии, склад активен) */
  inSale: Scalars['Boolean']['output'];
  /** Признак актуальности цены товара */
  isActual?: Maybe<Scalars['Boolean']['output']>;
  /** Количество бонусных баллов, начисляемых за покупку (если применимо) */
  loyaltyScope?: Maybe<Scalars['Float']['output']>;
  /** Кратность продажи (минимальное количество для заказа) */
  multyQty?: Maybe<Scalars['Float']['output']>;
  /** Наименование товара */
  name?: Maybe<Scalars['String']['output']>;
  /** OEM-номер товара (если указан) */
  oem?: Maybe<Scalars['String']['output']>;
  /** Информация о прайс-листе (складе), откуда предлагается товар */
  pricelist: OfferCalculatedPricelist;
  /** Информация о ценах (итоговая, спеццена, конкуренты, исходная) */
  prices: OfferCalculatedPrices;
  /** Идентификатор товара */
  productId: Scalars['Float']['output'];
  /** Остаток товара на складе */
  rest: Scalars['Float']['output'];
  /** Вес товара (если указан) */
  weight?: Maybe<Scalars['String']['output']>;
};

export type OfferCalculatedDelivery = {
  __typename?: 'OfferCalculatedDelivery';
  /** Стоимость авиадоставки, если доступно */
  aviaPrice?: Maybe<Scalars['Float']['output']>;
  /** Срок авиадоставки в днях, если доступно */
  aviaSrok?: Maybe<Scalars['Float']['output']>;
  /** Срок доставки в днях (от склада до клиента) */
  srok: Scalars['Float']['output'];
};

export type OfferCalculatedDimensions = {
  __typename?: 'OfferCalculatedDimensions';
  /** Глубина, см */
  depth?: Maybe<Scalars['Float']['output']>;
  /** Высота, см */
  height?: Maybe<Scalars['Float']['output']>;
  /** Ширина, см */
  width?: Maybe<Scalars['Float']['output']>;
};

export type OfferCalculatedPricelist = {
  __typename?: 'OfferCalculatedPricelist';
  /** ID направления (department/партнёр склада) для группировки авиа по направлениям */
  departmentId?: Maybe<Scalars['Float']['output']>;
  /** Идентификатор прайс-листа (склада) */
  id: Scalars['Float']['output'];
  /** Признак, что это наш (ЕТС) склад */
  isEts: Scalars['Boolean']['output'];
  /** Название прайс-листа */
  name: Scalars['String']['output'];
  /** Вероятность выполнения доставки (по данным склада) */
  probability: Scalars['Float']['output'];
  /** Краткое название прайс-листа (например, "ЕТС" или "ПС") */
  shortName: Scalars['String']['output'];
};

export type OfferCalculatedPrices = {
  __typename?: 'OfferCalculatedPrices';
  /** Итоговая цена для клиента с учетом всех скидок и коэффициентов */
  price: Scalars['Float']['output'];
  /** Исходная цена из прайс-листа без скидок и коэффициентов */
  priceOrigin: Scalars['Float']['output'];
  /** Список цен конкурентов по этому товару */
  rivalPrices: Array<OfferCalculatedRivalPrice>;
  /** Специальная цена для клиента, если есть */
  specialPrice?: Maybe<Scalars['Float']['output']>;
};

export type OfferCalculatedRivalPrice = {
  __typename?: 'OfferCalculatedRivalPrice';
  /** Название прайс-листа конкурента */
  name: Scalars['String']['output'];
  /** Цена конкурента */
  price: Scalars['Float']['output'];
};

export type OfferFilterInput = {
  active?: InputMaybe<Scalars['Boolean']['input']>;
  basketIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  priceListIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  productIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type OfferOutput = {
  __typename?: 'OfferOutput';
  /** is_actual db name */
  active: Scalars['Boolean']['output'];
  cost?: Maybe<Scalars['String']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  minPrice?: Maybe<Scalars['Float']['output']>;
  multQtySale: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  priceList?: Maybe<PriceListOutput>;
  priceListId?: Maybe<Scalars['Int']['output']>;
  product?: Maybe<ProductOutput>;
  productId: Scalars['BigInt']['output'];
  rest: Scalars['Int']['output'];
  weight?: Maybe<Scalars['String']['output']>;
};

export type OfferRequestEventOutput = {
  __typename?: 'OfferRequestEventOutput';
  item?: Maybe<OfferRequestItemChangedOutput>;
  message?: Maybe<OfferRequestMessageOutput>;
  offerRequestId: Scalars['Int']['output'];
  status?: Maybe<OfferRequestStatusOutput>;
  type: Scalars['String']['output'];
};

export type OfferRequestFilterInput = {
  accountId?: InputMaybe<Scalars['Int']['input']>;
  basketId?: InputMaybe<Scalars['Int']['input']>;
  id?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export type OfferRequestItemChangedOutput = {
  __typename?: 'OfferRequestItemChangedOutput';
  action: Scalars['String']['output'];
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  hitId?: Maybe<Scalars['BigInt']['output']>;
  id?: Maybe<Scalars['Int']['output']>;
  offerRequestId?: Maybe<Scalars['Int']['output']>;
  order?: Maybe<Scalars['Int']['output']>;
  productId?: Maybe<Scalars['BigInt']['output']>;
  quantity?: Maybe<Scalars['Int']['output']>;
};

export type OfferRequestItemOutput = {
  __typename?: 'OfferRequestItemOutput';
  dateCreate: Scalars['DateTime']['output'];
  hitId: Scalars['BigInt']['output'];
  id: Scalars['Int']['output'];
  offerRequestId: Scalars['Int']['output'];
  order: Scalars['Int']['output'];
  product?: Maybe<ProductOutput>;
  productId: Scalars['BigInt']['output'];
  quantity: Scalars['Int']['output'];
};

export type OfferRequestMessageOutput = {
  __typename?: 'OfferRequestMessageOutput';
  attachmentType: Scalars['String']['output'];
  attachmentUrl?: Maybe<Scalars['String']['output']>;
  content: Scalars['String']['output'];
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  offerRequestId: Scalars['Int']['output'];
  role: Scalars['String']['output'];
};

export type OfferRequestOutput = {
  __typename?: 'OfferRequestOutput';
  accountId: Scalars['Int']['output'];
  basket?: Maybe<BasketModel>;
  basketId: Scalars['Int']['output'];
  dateCreate: Scalars['DateTime']['output'];
  dateModified: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  items: Array<OfferRequestItemOutput>;
  messages: Array<OfferRequestMessageOutput>;
  orderId?: Maybe<Scalars['Int']['output']>;
  status: Scalars['String']['output'];
  title?: Maybe<Scalars['String']['output']>;
  userId: Scalars['Int']['output'];
};


export type OfferRequestOutputMessagesArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type OfferRequestStatusOutput = {
  __typename?: 'OfferRequestStatusOutput';
  action: Scalars['String']['output'];
  message?: Maybe<Scalars['String']['output']>;
  offerRequestId: Scalars['Int']['output'];
  status: Scalars['String']['output'];
};

export type Order = {
  __typename?: 'Order';
  comment?: Maybe<Scalars['String']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  items?: Maybe<Array<OrderItem>>;
  sum?: Maybe<Scalars['Float']['output']>;
};

export type OrderFilterInput = {
  /** Filter by Account IDs */
  accountIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Подстрока по company.name клиента (ILIKE) */
  clientSearch?: InputMaybe<Scalars['String']['input']>;
  /** Filter by Company IDs */
  companyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Нижняя граница по dateCreate заказа (inclusive), границы задаёт клиент */
  dateFrom?: InputMaybe<Scalars['DateTime']['input']>;
  /** Верхняя граница по dateCreate заказа (inclusive) */
  dateTo?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by Order IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Лимит строк списка; для корневого query orders см. дефолт на резолвере */
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type OrderItem = {
  __typename?: 'OrderItem';
  brand?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  offerId?: Maybe<Scalars['Float']['output']>;
  price?: Maybe<Scalars['Float']['output']>;
  priceId?: Maybe<Scalars['Float']['output']>;
  productId?: Maybe<Scalars['Float']['output']>;
  qty?: Maybe<Scalars['Float']['output']>;
};

export type OrderOutput = {
  __typename?: 'OrderOutput';
  account?: Maybe<AccountOutput>;
  accountId: Scalars['Int']['output'];
  clientCompanyName?: Maybe<Scalars['String']['output']>;
  clientResponsible?: Maybe<UserOutput>;
  comment?: Maybe<Scalars['String']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['Int']['output'];
  items: Array<ItemOutput>;
  itemsCount: Scalars['Int']['output'];
  sum?: Maybe<Scalars['Float']['output']>;
  uuid?: Maybe<Scalars['String']['output']>;
};

export type OzonBonusHistory = {
  __typename?: 'OzonBonusHistory';
  date: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  points: Scalars['Int']['output'];
  subtype?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  type?: Maybe<Scalars['String']['output']>;
  userName?: Maybe<Scalars['String']['output']>;
};

export type OzonBrandRateCreateNestedInput = {
  brandId: Scalars['Int']['input'];
  id?: InputMaybe<Scalars['ID']['input']>;
  rate: Scalars['Float']['input'];
};

export type OzonBrandRateOutput = {
  __typename?: 'OzonBrandRateOutput';
  bonusPersonId: Scalars['Int']['output'];
  brandId: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  rate: Scalars['Float']['output'];
};

export type OzonBrandRateUpdateInput = {
  id: Scalars['ID']['input'];
  rate?: InputMaybe<Scalars['Float']['input']>;
};

export type OzonCreateInput = {
  approved?: InputMaybe<Scalars['Boolean']['input']>;
  brandRates?: InputMaybe<Array<OzonBrandRateCreateNestedInput>>;
  contactPersonId: Scalars['Int']['input'];
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  phoneId: Scalars['Int']['input'];
};

export type OzonDepartmentOutput = {
  __typename?: 'OzonDepartmentOutput';
  bonusPersonId: Scalars['Int']['output'];
  departmentId: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
};

export type OzonDepartmentUpdateInput = {
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  id: Scalars['ID']['input'];
};

export type OzonFilterInput = {
  approved?: InputMaybe<Scalars['Boolean']['input']>;
  contactPersonIds?: InputMaybe<Array<Scalars['Float']['input']>>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  phoneIds?: InputMaybe<Array<Scalars['Float']['input']>>;
};

export type OzonOutput = {
  __typename?: 'OzonOutput';
  approved: Scalars['Boolean']['output'];
  /** История бонусных операций по участнику (bonus_person_reward) */
  bonusHistory: Array<Maybe<OzonBonusHistory>>;
  brandRates?: Maybe<Array<OzonBrandRateOutput>>;
  contactPerson?: Maybe<ContactOutput>;
  contactPersonId: Scalars['Int']['output'];
  dateCreate: Scalars['DateTime']['output'];
  departments?: Maybe<Array<OzonDepartmentOutput>>;
  id: Scalars['Int']['output'];
  phone?: Maybe<ContactPhoneOutput>;
  phoneId: Scalars['Int']['output'];
};

export type OzonUpdateInput = {
  approved?: InputMaybe<Scalars['Boolean']['input']>;
  brandRates?: InputMaybe<Array<OzonBrandRateCreateNestedInput>>;
  contactPersonId?: InputMaybe<Scalars['Int']['input']>;
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  id: Scalars['Int']['input'];
  phoneId?: InputMaybe<Scalars['Int']['input']>;
};

export type PartNumberSearchInput = {
  brand?: InputMaybe<Scalars['String']['input']>;
  part_number: Scalars['String']['input'];
};

export type PartNumberSearchResult = {
  __typename?: 'PartNumberSearchResult';
  brand?: Maybe<Scalars['String']['output']>;
  found?: Maybe<ProductSearch>;
  part_number: Scalars['String']['output'];
};

export type PartnerPeriodMapDirectionInput = {
  days: Scalars['Int']['input'];
  toId: Scalars['Int']['input'];
};

export type PartnerPeriodMapFilterInput = {
  fromId?: InputMaybe<Scalars['Int']['input']>;
  fromIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  periodTypeId?: InputMaybe<Scalars['Int']['input']>;
  toId?: InputMaybe<Scalars['Int']['input']>;
  toIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type PartnerPeriodMapOutput = {
  __typename?: 'PartnerPeriodMapOutput';
  days: Scalars['Int']['output'];
  fromId: Scalars['Int']['output'];
  id: Scalars['Int']['output'];
  periodTypeId: Scalars['Int']['output'];
  toId: Scalars['Int']['output'];
};

export type PartnerPeriodMapSaveDirectionsInput = {
  directions: Array<PartnerPeriodMapDirectionInput>;
  fromId: Scalars['Int']['input'];
  periodTypeId: Scalars['Int']['input'];
};

export type PartnerPeriodTypeOutput = {
  __typename?: 'PartnerPeriodTypeOutput';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

/** Периоды времени для фильтрации данных */
export enum Period {
  Last_6Months = 'LAST_6_MONTHS',
  /** Последние 24 часа */
  Last_24H = 'LAST_24H',
  /** Прошлый месяц */
  PrevMonth = 'PREV_MONTH',
  /** Прошлая неделя */
  PrevWeek = 'PREV_WEEK',
  /** Прошлый год */
  PrevYear = 'PREV_YEAR',
  /** Этот месяц */
  ThisMonth = 'THIS_MONTH',
  /** Эта неделя */
  ThisWeek = 'THIS_WEEK',
  /** Этот год */
  ThisYear = 'THIS_YEAR',
  /** Сегодня */
  Today = 'TODAY',
  /** Вчера */
  Yesterday = 'YESTERDAY'
}

export type PriceListFilterInput = {
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  status?: InputMaybe<Scalars['String']['input']>;
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type PriceListOutput = {
  __typename?: 'PriceListOutput';
  autoLoadEmailSettings?: Maybe<Scalars['JSON']['output']>;
  autoLoadingEmail?: Maybe<Scalars['String']['output']>;
  autoLoadingEnabled?: Maybe<Scalars['Boolean']['output']>;
  autoLoadingFormulas?: Maybe<Array<Scalars['String']['output']>>;
  coef: Scalars['Float']['output'];
  contractor?: Maybe<ContractorOutput>;
  contractorId?: Maybe<Scalars['Int']['output']>;
  currencyId: Scalars['String']['output'];
  currencyValue?: Maybe<Scalars['Float']['output']>;
  dateCreate?: Maybe<Scalars['String']['output']>;
  deliveryDays?: Maybe<Scalars['Int']['output']>;
  deliveryProb?: Maybe<Scalars['Int']['output']>;
  deliveryProbId?: Maybe<Scalars['Int']['output']>;
  department?: Maybe<DepartmentOutput>;
  departmentId?: Maybe<Scalars['Int']['output']>;
  id: Scalars['Int']['output'];
  lastUpload?: Maybe<PriceListUploadOutput>;
  lastUploadOverdue?: Maybe<Scalars['Boolean']['output']>;
  minSum?: Maybe<Scalars['String']['output']>;
  multiplicitySaleTemplate?: Maybe<MultiplicitySaleTemplateOutput>;
  multiplicitySaleTemplateId?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  offersCount?: Maybe<Scalars['Int']['output']>;
  onecId?: Maybe<Scalars['String']['output']>;
  orderSum?: Maybe<Scalars['String']['output']>;
  priceCode1c?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
  trusted?: Maybe<Scalars['Boolean']['output']>;
  type?: Maybe<PriceTypeOutput>;
  typeId?: Maybe<Scalars['Int']['output']>;
  updateDays?: Maybe<Scalars['Int']['output']>;
  uploadCompositeOverdueHint?: Maybe<Scalars['String']['output']>;
  uploadCompositeStatus?: Maybe<PricelistCompositeUploadStatus>;
  uploadMapping?: Maybe<Array<Scalars['Int']['output']>>;
  uploads?: Maybe<Array<PriceListUploadOutput>>;
};


export type PriceListOutputLastUploadArgs = {
  filter?: InputMaybe<PriceListUploadFilterInput>;
};


export type PriceListOutputUploadsArgs = {
  filter?: InputMaybe<PriceListUploadFilterInput>;
};

export type PriceListUpdateInput = {
  autoLoadEmailSettings?: InputMaybe<Scalars['JSON']['input']>;
  autoLoadingEmail?: InputMaybe<Scalars['String']['input']>;
  autoLoadingEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  autoLoadingFormulas?: InputMaybe<Array<Scalars['String']['input']>>;
  coef?: InputMaybe<Scalars['Float']['input']>;
  contractorId?: InputMaybe<Scalars['Int']['input']>;
  currencyId?: InputMaybe<Scalars['String']['input']>;
  currencyValue?: InputMaybe<Scalars['Float']['input']>;
  deliveryDays?: InputMaybe<Scalars['Int']['input']>;
  deliveryProb?: InputMaybe<Scalars['Int']['input']>;
  deliveryProbId?: InputMaybe<Scalars['Int']['input']>;
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  id: Scalars['Int']['input'];
  minSum?: InputMaybe<Scalars['String']['input']>;
  multiplicitySaleTemplateId?: InputMaybe<Scalars['Int']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  onecId?: InputMaybe<Scalars['String']['input']>;
  priceCode1c?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
  trusted?: InputMaybe<Scalars['Boolean']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
  updateDays?: InputMaybe<Scalars['Int']['input']>;
  uploadMapping?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type PriceListUploadFilterInput = {
  /** Filter by price list ID */
  priceListId?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<Status>;
};

export type PriceListUploadOutput = {
  __typename?: 'PriceListUploadOutput';
  chatgptAttempts?: Maybe<Scalars['Int']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  dateUpdate: Scalars['DateTime']['output'];
  errorMessage?: Maybe<Scalars['String']['output']>;
  filename: Scalars['String']['output'];
  filepath?: Maybe<Scalars['String']['output']>;
  fromAddress?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  jobId?: Maybe<Scalars['String']['output']>;
  originalRowNumber: Scalars['Int']['output'];
  priceList?: Maybe<PriceListOutput>;
  priceListId?: Maybe<Scalars['Int']['output']>;
  status: Status;
  user?: Maybe<UserBaseOutput>;
  userId: Scalars['Int']['output'];
  validRows?: Maybe<Scalars['Int']['output']>;
};

export type PriceListUploadProductFilterInput = {
  /** ID записи загрузки (price_list_upload.id), тот же id, что в списке priceListUploads / журнале импорта */
  priceListUploadId: Scalars['Int']['input'];
};

export type PriceListUploadProductOutput = {
  __typename?: 'PriceListUploadProductOutput';
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  price: Scalars['Float']['output'];
  priceWithMarkup?: Maybe<Scalars['Float']['output']>;
  product?: Maybe<ProductOutput>;
  productId?: Maybe<Scalars['BigInt']['output']>;
  qty: Scalars['Int']['output'];
};

/** Фильтр постраничной выборки строк импорта (price_list_upload_product) */
export type PriceListUploadProductPageFilterInput = {
  /** ID записи загрузки (price_list_upload.id), тот же id, что в списке priceListUploads / журнале импорта */
  priceListUploadId: Scalars['Int']['input'];
  /** Точное совпадение с артикулом товара (product.oem), как в БД. Без подстроки и без ILIKE. Пусто — все строки загрузки. */
  productOem?: InputMaybe<Scalars['String']['input']>;
  /** Смещение (OFFSET), по умолчанию 0 */
  skip?: InputMaybe<Scalars['Int']['input']>;
  /** Размер страницы (LIMIT), по умолчанию 500, максимум 500 */
  take?: InputMaybe<Scalars['Int']['input']>;
};

/** Страница строк импорта прайса с общим количеством (серверная пагинация) */
export type PriceListUploadProductPageOutput = {
  __typename?: 'PriceListUploadProductPageOutput';
  items: Array<PriceListUploadProductOutput>;
  totalCount: Scalars['Int']['output'];
};

export type PriceTypeOutput = {
  __typename?: 'PriceTypeOutput';
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
  visible: Scalars['Boolean']['output'];
};

/** Сводный статус загрузки прайслиста */
export enum PricelistCompositeUploadStatus {
  NoUpdateInterval = 'NoUpdateInterval',
  Overdue = 'Overdue',
  PricelistDisabled = 'PricelistDisabled',
  UploadFailed = 'UploadFailed',
  UploadOk = 'UploadOk',
  UploadProcessing = 'UploadProcessing'
}

export type PricelistCreateInput = {
  autoLoadEmailSettings?: InputMaybe<Scalars['JSON']['input']>;
  autoLoadingEmail?: InputMaybe<Scalars['String']['input']>;
  autoLoadingEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  autoLoadingFormulas?: InputMaybe<Array<Scalars['String']['input']>>;
  coef: Scalars['Float']['input'];
  contractorId?: InputMaybe<Scalars['Int']['input']>;
  currencyId: Scalars['String']['input'];
  currencyValue?: InputMaybe<Scalars['Float']['input']>;
  deliveryDays: Scalars['Int']['input'];
  deliveryProb?: InputMaybe<Scalars['Int']['input']>;
  deliveryProbId?: InputMaybe<Scalars['Int']['input']>;
  departmentId: Scalars['Int']['input'];
  minSum?: InputMaybe<Scalars['String']['input']>;
  multiplicitySaleTemplateId: Scalars['Int']['input'];
  name: Scalars['String']['input'];
  onecId?: InputMaybe<Scalars['String']['input']>;
  priceCode1c?: InputMaybe<Scalars['String']['input']>;
  status: Scalars['String']['input'];
  trusted?: InputMaybe<Scalars['Boolean']['input']>;
  typeId: Scalars['Int']['input'];
  updateDays?: InputMaybe<Scalars['Int']['input']>;
  uploadMapping?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type PricelistForceLatestAutoloadEmailPayload = {
  __typename?: 'PricelistForceLatestAutoloadEmailPayload';
  message?: Maybe<Scalars['String']['output']>;
  ok: Scalars['Boolean']['output'];
};

export type ProductBase = {
  __typename?: 'ProductBase';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
};

export type ProductCrossesFilterInput = {
  hasCatalogs?: InputMaybe<Scalars['Boolean']['input']>;
};

export type ProductFilterInput = {
  brand?: InputMaybe<Scalars['String']['input']>;
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  groupIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  ids?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  nameSearch?: InputMaybe<Scalars['String']['input']>;
  oem?: InputMaybe<Scalars['String']['input']>;
  oemSearch?: InputMaybe<Scalars['String']['input']>;
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type ProductHitHistory = {
  __typename?: 'ProductHitHistory';
  brand?: Maybe<Scalars['String']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  productId?: Maybe<Scalars['Float']['output']>;
};

export type ProductImage = {
  __typename?: 'ProductImage';
  brand?: Maybe<Scalars['String']['output']>;
  id: Scalars['Float']['output'];
  oem?: Maybe<Scalars['String']['output']>;
  path: Scalars['String']['output'];
  productId?: Maybe<Scalars['Float']['output']>;
};

export type ProductImageOutput = {
  __typename?: 'ProductImageOutput';
  id: Scalars['BigInt']['output'];
  path: Scalars['String']['output'];
  productId: Scalars['BigInt']['output'];
};

export type ProductOffer = {
  __typename?: 'ProductOffer';
  alternatives?: Maybe<Array<Alternative>>;
  associated?: Maybe<Array<ProductStockModel>>;
  complexReplaces?: Maybe<Array<ComplexReplace>>;
  images: Array<ProductImage>;
  inCatalogs?: Maybe<Scalars['Boolean']['output']>;
  kits?: Maybe<Array<Kit>>;
  offers: Array<OfferCalculated>;
  params?: Maybe<Array<ProductParam>>;
  product: ProductBase;
};

export type ProductOutput = {
  __typename?: 'ProductOutput';
  brand: BrandOutput;
  brandId: Scalars['Int']['output'];
  crossGroupId?: Maybe<Scalars['Int']['output']>;
  crossGroupIdOld?: Maybe<Scalars['Int']['output']>;
  crosses: Array<ProductOutput>;
  dateCreate: Scalars['DateTime']['output'];
  groupId?: Maybe<Scalars['BigInt']['output']>;
  id: Scalars['BigInt']['output'];
  images: Array<ProductImageOutput>;
  name?: Maybe<Scalars['String']['output']>;
  oem: Scalars['String']['output'];
  params: Array<ProductParamOutput>;
  typeId?: Maybe<Scalars['Int']['output']>;
  weight?: Maybe<Scalars['String']['output']>;
};


export type ProductOutputCrossesArgs = {
  filter?: InputMaybe<ProductCrossesFilterInput>;
};

export type ProductParam = {
  __typename?: 'ProductParam';
  id: Scalars['Float']['output'];
  name: Scalars['String']['output'];
  typeId?: Maybe<Scalars['Float']['output']>;
  value?: Maybe<Scalars['String']['output']>;
};

export type ProductParamOutput = {
  __typename?: 'ProductParamOutput';
  id: Scalars['BigInt']['output'];
  name: Scalars['String']['output'];
  productId: Scalars['BigInt']['output'];
  typeId?: Maybe<Scalars['Int']['output']>;
  value?: Maybe<Scalars['String']['output']>;
};

export type ProductSearch = {
  __typename?: 'ProductSearch';
  brand?: Maybe<Scalars['String']['output']>;
  department?: Maybe<Scalars['Float']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  hitId: Scalars['Float']['output'];
  hitKey?: Maybe<Scalars['String']['output']>;
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  stockType?: Maybe<StockType>;
  total?: Maybe<Scalars['Float']['output']>;
};

export type ProductStockModel = {
  __typename?: 'ProductStockModel';
  brand?: Maybe<Scalars['String']['output']>;
  groupId?: Maybe<Scalars['Float']['output']>;
  id: Scalars['Float']['output'];
  name?: Maybe<Scalars['String']['output']>;
  oem?: Maybe<Scalars['String']['output']>;
  stockType?: Maybe<StockType>;
};

export type ProfileModel = {
  __typename?: 'ProfileModel';
  accountId: Scalars['Int']['output'];
  componentRights?: Maybe<Array<ComponentRightModel>>;
  email: Scalars['String']['output'];
  role: RoleFront;
  userId?: Maybe<Scalars['Int']['output']>;
};

export type Query = {
  __typename?: 'Query';
  account?: Maybe<AccountOutput>;
  accountDetail: AccountDetail;
  accountSearch: Array<AccountSearch>;
  accountSessions: Array<SessionOutput>;
  accounts: Array<AccountOutput>;
  addresses: Array<AddressOutput>;
  /** Список перемещений ORA для админского канбана (логистика / partner_map). */
  adminDashOraProductMoves: Array<AdminDashOraProductMoveOutput>;
  alternatives: Array<Alternative>;
  basket?: Maybe<BasketModel>;
  baskets: Array<BasketModel>;
  brand?: Maybe<BrandOutput>;
  brands: Array<BrandOutput>;
  callProvider?: Maybe<CallProviderOutput>;
  callProviders: Array<CallProviderOutput>;
  calls: Array<CallOutput>;
  catalogLevelIdsByProductId: Array<Scalars['Int']['output']>;
  catalogLevels: Array<CatalogLevelOutput>;
  catalogProducts: Array<CatalogProductOutput>;
  client?: Maybe<ClientOutput>;
  clientAnalyses: Array<ClientAnalysOutput>;
  clientPotentialQueries: Array<ClientPotentialQueryOutput>;
  clientPotentialQuery?: Maybe<ClientPotentialQueryOutput>;
  /** Получение списка клиентов с фильтрацией */
  clients: Array<ClientOutput>;
  /** Получение списка компаний с фильтрацией */
  companies: Array<CompanyOutput>;
  company?: Maybe<CompanyOutput>;
  components: Array<ComponentOutput>;
  contact?: Maybe<ContactOutput>;
  contacts: Array<ContactOutput>;
  contractor?: Maybe<ContractorOutput>;
  /** Список контрагентов клиента текущего аккаунта (из контекста AuthGuard). Для формы создания возврата. */
  contractorsAccountCtx: Array<ContractorOutput>;
  currencies: Array<CurrencyOutput>;
  department: DepartmentOutput;
  departmentMaps: Array<DepartmentMapOutput>;
  departments: Array<DepartmentOutput>;
  /** Публичный список подразделений (без авторизации) */
  departmentsPublic: Array<DepartmentOutput>;
  discountBrands: Array<DiscountBrandOutput>;
  discounts: Array<DiscountOutput>;
  /** Последний токен внешнего API (isApi) для текущего аккаунта. Только если у аккаунта включён apiEnabled; иначе null. */
  extApiToken?: Maybe<ExtApiTokenOutput>;
  /** Детали документа возврата (товары/ГТД) из OData 1С по Ref_Key (guid) и коду контрагента. */
  findUpdDocumentByOnecId?: Maybe<RefundRequestUpdDocumentOutput>;
  /** УПД и контакты по контрагенту (код 1С) и периоду. Для формы создания возврата. Контрагент должен относиться к клиенту текущего аккаунта. */
  findUpds: RefundRequestFindUpdsOutput;
  getCredit: GetCreditOutput;
  getWarehouseOrderReport: Array<WarehouseOrderReportFlatModel>;
  hit?: Maybe<HitOutput>;
  hitOffer?: Maybe<HitOfferOutput>;
  hitOffers: Array<HitOfferOutput>;
  hits: Array<HitOutput>;
  items: Array<ItemOutput>;
  kits: Array<Kit>;
  /** Получение списка лояльностей с фильтрацией */
  loyalties: Array<LoyaltyOutput>;
  loyalty?: Maybe<LoyaltyOutput>;
  /** Контекст бонусной программы для текущего аккаунта (доступные баллы, подключена ли программа) */
  loyaltyAccountCtx: LoyaltyAccountCtx;
  /** Один продукт лояльности по id для формы редактирования */
  loyaltyProduct?: Maybe<LoyaltyProductOutput>;
  /** Получение продуктов лояльности для аккаунта */
  loyaltyProductsAccountCtx: Array<LoyaltyProductOutput>;
  loyaltyReportOrderStat: Array<LoyaltyOrderStatOutput>;
  loyaltyReportStat: Array<LoyaltyReportStatDto>;
  /** KPI: id секций, где пользователю можно показывать абсолютные суммы (drawer и т.п.). При праве `kpi_view_sum` — все секции; иначе руководитель/подсекции/access + своя `user.section`. */
  managerKpiAllowedSectionIds: Array<Scalars['Int']['output']>;
  /** KPI New: company и sections (год / KPI месяца / продажи по месяцам YTD), пользователи без полного snapshot; менеджеры с месячным планом продаж > 0 */
  managerKpiNewTeamReport: ManagerKpiNewTeamReportOutput;
  /** KPI New (drawer): рекомендации по месячным планам относительно траектории годового плана дивизиона (рабочие дни). Фильтр — как у managerKpiNewTeamReport. Год: текущий или ±1; граница fixed/future — локальное «сегодня» на сервере (см. поле currentMonthIndex0 в ответе). */
  managerKpiPlanCorrectionRecommendations?: Maybe<ManagerKpiPlanCorrectionRecommendationsOutput>;
  /** Планы месяца, summary по авторам и clientIds (текущий месяц и 4 календарных месяца для «купивших»), портфель, ABC по potential. */
  managerSalesPlanSnapshots: Array<ManagerSalesPlanSnapshotOutput>;
  meeting?: Maybe<MeetingOutput>;
  meetings: Array<MeetingOutput>;
  minOrderSumOptions: Array<MinOrderSumOptionOutput>;
  myRecentCallsWithoutClient: Array<CallOutput>;
  offer?: Maybe<OfferOutput>;
  offerRequest?: Maybe<OfferRequestOutput>;
  offerRequests: Array<OfferRequestOutput>;
  offers: Array<OfferOutput>;
  offersCalculated: Array<OfferCalculated>;
  order?: Maybe<OrderOutput>;
  orders: Array<OrderOutput>;
  ordersAccountCtx: Array<Order>;
  ozon?: Maybe<OzonOutput>;
  /** Получение списка бонусных лиц (Ozon) с фильтрацией */
  ozons: Array<OzonOutput>;
  partnerPeriodMaps: Array<PartnerPeriodMapOutput>;
  partnerPeriodTypes: Array<PartnerPeriodTypeOutput>;
  /** Строки импорта (price_list_upload_product) по ID записи загрузки (price_list_upload.id, как в priceListUploads) */
  priceListUploadProducts: Array<PriceListUploadProductOutput>;
  /** Страница строк импорта с totalCount для пагинации (без изменения priceListUploadProducts). Порядок фиксирован: price_list_upload_product.id ASC — стабильные skip/take. */
  priceListUploadProductsPage: PriceListUploadProductPageOutput;
  /** Get price list uploads with optional filtering */
  priceListUploads: Array<PriceListUploadOutput>;
  priceType?: Maybe<PriceTypeOutput>;
  priceTypes: Array<PriceTypeOutput>;
  pricelist?: Maybe<PriceListOutput>;
  pricelists: Array<PriceListOutput>;
  product?: Maybe<ProductOutput>;
  productHitHistory: Array<ProductHitHistory>;
  productHitHistoryByUser: Array<ProductHitHistory>;
  productOffer: ProductOffer;
  productSearch: Array<ProductSearch>;
  productSearchByPartNumbers: Array<PartNumberSearchResult>;
  products: Array<ProductOutput>;
  profile: ProfileModel;
  realizations: Array<RealizationOutput>;
  refundBrandResponsibles: Array<RefundBrandResponsibleOutput>;
  refundDocuments: Array<RefundDocumentOutput>;
  /** Одна заявка на возврат по id или uuid. */
  refundRequest?: Maybe<RefundRequestOutput>;
  refundRequestChatMessages: Array<RefundRequestChatMessageOutput>;
  /** Справочник статусов заявок на возврат. */
  refundRequestStatuses: Array<RefundRequestStatusOutput>;
  /** Список заявок на возврат с единым typed filter. */
  refundRequests: Array<RefundRequestOutput>;
  role?: Maybe<RoleOutput>;
  roleComponentRights: Array<ComponentUserRightOutput>;
  roles: Array<RoleOutput>;
  /** Поиск контрагентов в БД и/или через dadata API. При accountId — только контрагенты клиента этого аккаунта. */
  searchContractors: Array<ContractorOutput>;
  section?: Maybe<SectionOutput>;
  sections: Array<SectionOutput>;
  stoRepairBoard: StoRepairBoardOutput;
  summary: Array<SaleSummary>;
  tableStates: Array<UserTableFilterOutput>;
  task?: Maybe<TaskOutput>;
  tasks: Array<TaskOutput>;
  /** Получение списка всех типов сервисов */
  typeServices: Array<TypeServiceOutput>;
  user?: Maybe<UserOutput>;
  userComponentRights: Array<ComponentUserRightOutput>;
  users: Array<UserOutput>;
};


export type QueryAccountArgs = {
  id: Scalars['Int']['input'];
};


export type QueryAccountDetailArgs = {
  id: Scalars['Float']['input'];
};


export type QueryAccountSearchArgs = {
  query: Scalars['String']['input'];
};


export type QueryAccountSessionsArgs = {
  accountId: Scalars['Int']['input'];
};


export type QueryAccountsArgs = {
  filter?: InputMaybe<AccountFilterInput>;
};


export type QueryAddressesArgs = {
  ids: Array<Scalars['String']['input']>;
};


export type QueryAlternativesArgs = {
  productId: Scalars['Float']['input'];
};


export type QueryBasketArgs = {
  id: Scalars['Float']['input'];
};


export type QueryBrandArgs = {
  id: Scalars['Int']['input'];
};


export type QueryBrandsArgs = {
  filter?: InputMaybe<BrandFilterInput>;
};


export type QueryCallProviderArgs = {
  id: Scalars['Int']['input'];
};


export type QueryCallsArgs = {
  filter?: InputMaybe<CallFilterInput>;
};


export type QueryCatalogLevelIdsByProductIdArgs = {
  productId: Scalars['String']['input'];
};


export type QueryCatalogLevelsArgs = {
  hitId?: InputMaybe<Scalars['Int']['input']>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  productId?: InputMaybe<Scalars['String']['input']>;
};


export type QueryCatalogProductsArgs = {
  catalogLevelId: Scalars['Int']['input'];
  hitId?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryClientArgs = {
  id: Scalars['Int']['input'];
};


export type QueryClientAnalysesArgs = {
  filter?: InputMaybe<ClientAnalysFilterInput>;
};


export type QueryClientPotentialQueriesArgs = {
  filter?: InputMaybe<ClientPotentialQueryFilterInput>;
};


export type QueryClientPotentialQueryArgs = {
  id: Scalars['Float']['input'];
};


export type QueryClientsArgs = {
  excludeSummaryFilters?: InputMaybe<Array<RealizationSummaryFilterInputClientCtx>>;
  filter?: InputMaybe<ClientFilterInput>;
  includeSummaryFilters?: InputMaybe<Array<RealizationSummaryFilterInputClientCtx>>;
};


export type QueryCompaniesArgs = {
  filter?: InputMaybe<CompanyFilterInput>;
};


export type QueryCompanyArgs = {
  id: Scalars['Int']['input'];
};


export type QueryComponentsArgs = {
  filter?: InputMaybe<ComponentFilterInput>;
};


export type QueryContactArgs = {
  id: Scalars['Int']['input'];
};


export type QueryContactsArgs = {
  filter?: InputMaybe<ContactFilterInput>;
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
};


export type QueryContractorArgs = {
  id: Scalars['Int']['input'];
};


export type QueryDepartmentArgs = {
  id: Scalars['Int']['input'];
};


export type QueryDepartmentMapsArgs = {
  filter?: InputMaybe<DepartmentMapFilterInput>;
};


export type QueryDiscountBrandsArgs = {
  accountId: Scalars['Int']['input'];
};


export type QueryFindUpdDocumentByOnecIdArgs = {
  contractorCode: Scalars['String']['input'];
  onecId: Scalars['String']['input'];
};


export type QueryFindUpdsArgs = {
  contractorCode: Scalars['String']['input'];
  dateBegin: Scalars['String']['input'];
  dateEnd: Scalars['String']['input'];
};


export type QueryGetWarehouseOrderReportArgs = {
  endDate: Scalars['String']['input'];
  groupBy?: InputMaybe<Scalars['String']['input']>;
  onlyWorkDays?: InputMaybe<Scalars['Boolean']['input']>;
  startDate: Scalars['String']['input'];
  warehouseIds?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type QueryHitArgs = {
  id: Scalars['Int']['input'];
};


export type QueryHitOfferArgs = {
  id: Scalars['Int']['input'];
};


export type QueryHitOffersArgs = {
  filter?: InputMaybe<HitOfferFilterInput>;
};


export type QueryHitsArgs = {
  filter?: InputMaybe<HitFilterInput>;
};


export type QueryItemsArgs = {
  filter?: InputMaybe<ItemFilterInput>;
};


export type QueryKitsArgs = {
  productId: Scalars['Float']['input'];
};


export type QueryLoyaltiesArgs = {
  filter?: InputMaybe<LoyaltyFilterInput>;
};


export type QueryLoyaltyArgs = {
  id: Scalars['Int']['input'];
};


export type QueryLoyaltyProductArgs = {
  id: Scalars['Int']['input'];
};


export type QueryLoyaltyReportOrderStatArgs = {
  period?: InputMaybe<Array<Scalars['String']['input']>>;
};


export type QueryManagerKpiNewTeamReportArgs = {
  filter?: InputMaybe<ManagerReportFilterInput>;
};


export type QueryManagerKpiPlanCorrectionRecommendationsArgs = {
  filter?: InputMaybe<ManagerReportFilterInput>;
  input: ManagerKpiPlanCorrectionRecommendationsInput;
};


export type QueryManagerSalesPlanSnapshotsArgs = {
  filter?: InputMaybe<ManagerReportFilterInput>;
};


export type QueryMeetingArgs = {
  id: Scalars['Float']['input'];
};


export type QueryMeetingsArgs = {
  filter?: InputMaybe<MeetingFilterInput>;
};


export type QueryOfferArgs = {
  id: Scalars['Int']['input'];
};


export type QueryOfferRequestArgs = {
  id: Scalars['Int']['input'];
};


export type QueryOfferRequestsArgs = {
  filter?: InputMaybe<OfferRequestFilterInput>;
};


export type QueryOffersArgs = {
  filter?: InputMaybe<OfferFilterInput>;
};


export type QueryOffersCalculatedArgs = {
  basketId?: InputMaybe<Scalars['Float']['input']>;
  hitId: Scalars['Float']['input'];
  inStock?: InputMaybe<Scalars['Boolean']['input']>;
  pricelistIds?: InputMaybe<Array<Scalars['Float']['input']>>;
  productId: Scalars['Float']['input'];
  productIdOnly?: InputMaybe<Scalars['Float']['input']>;
};


export type QueryOrderArgs = {
  id: Scalars['Int']['input'];
};


export type QueryOrdersArgs = {
  filter?: InputMaybe<OrderFilterInput>;
};


export type QueryOzonArgs = {
  id: Scalars['Int']['input'];
};


export type QueryOzonsArgs = {
  filter?: InputMaybe<OzonFilterInput>;
};


export type QueryPartnerPeriodMapsArgs = {
  filter?: InputMaybe<PartnerPeriodMapFilterInput>;
};


export type QueryPriceListUploadProductsArgs = {
  filter: PriceListUploadProductFilterInput;
};


export type QueryPriceListUploadProductsPageArgs = {
  filter: PriceListUploadProductPageFilterInput;
};


export type QueryPriceListUploadsArgs = {
  filter?: InputMaybe<PriceListUploadFilterInput>;
};


export type QueryPriceTypeArgs = {
  id: Scalars['Int']['input'];
};


export type QueryPricelistArgs = {
  id: Scalars['Int']['input'];
};


export type QueryPricelistsArgs = {
  filter?: InputMaybe<PriceListFilterInput>;
};


export type QueryProductArgs = {
  id: Scalars['Int']['input'];
};


export type QueryProductOfferArgs = {
  basketId?: InputMaybe<Scalars['Float']['input']>;
  hitId?: InputMaybe<Scalars['Int']['input']>;
  productId: Scalars['Float']['input'];
};


export type QueryProductSearchArgs = {
  brand?: InputMaybe<Scalars['String']['input']>;
  query: Scalars['String']['input'];
  type?: InputMaybe<Scalars['Float']['input']>;
};


export type QueryProductSearchByPartNumbersArgs = {
  items: Array<PartNumberSearchInput>;
  type?: InputMaybe<Scalars['Float']['input']>;
};


export type QueryProductsArgs = {
  filter?: InputMaybe<ProductFilterInput>;
};


export type QueryRealizationsArgs = {
  filter?: InputMaybe<RealizationFilterInput>;
};


export type QueryRefundDocumentsArgs = {
  refundBrandResponsibleId?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryRefundRequestArgs = {
  id?: InputMaybe<Scalars['RefundRequestId']['input']>;
  uuid?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRefundRequestChatMessagesArgs = {
  refundRequestId: Scalars['RefundRequestId']['input'];
};


export type QueryRefundRequestsArgs = {
  filter?: InputMaybe<RefundRequestFilterInput>;
};


export type QueryRoleArgs = {
  id: Scalars['Int']['input'];
};


export type QueryRoleComponentRightsArgs = {
  roleId: Scalars['Int']['input'];
};


export type QueryRolesArgs = {
  moduleId?: InputMaybe<Scalars['Int']['input']>;
};


export type QuerySearchContractorsArgs = {
  filter: ContractorSearchFilterInput;
};


export type QuerySectionArgs = {
  id: Scalars['Int']['input'];
};


export type QuerySummaryArgs = {
  filter: RealizationSummaryFilterInput;
};


export type QueryTableStatesArgs = {
  filter: UserTableFilterFilterInput;
};


export type QueryTaskArgs = {
  id: Scalars['String']['input'];
};


export type QueryTasksArgs = {
  filter?: InputMaybe<TaskFilterInput>;
};


export type QueryUserArgs = {
  id: Scalars['Int']['input'];
};


export type QueryUserComponentRightsArgs = {
  userId: Scalars['Int']['input'];
};


export type QueryUsersArgs = {
  filter?: InputMaybe<UserFilterInput>;
};

export type RealizationFilterInput = {
  /** Filter by Author IDs */
  authorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Brand IDs */
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Client IDs */
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Contractor IDs */
  contractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Department IDs */
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by document name */
  docName?: InputMaybe<Scalars['String']['input']>;
  /** Exclude Company IDs */
  excludeCompanyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Exclude Contractor IDs */
  excludeContractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Group IDs */
  groupIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Realization ID */
  id?: InputMaybe<Scalars['Int']['input']>;
  /** Filter only work days */
  onlyWorkDays?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period */
  periodType?: InputMaybe<Period>;
  /** Filter by Product IDs */
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  /** Filter by Section IDs */
  sectionIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type RealizationFilterInputClientCtx = {
  /** Filter by Author IDs */
  authorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Brand IDs */
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Contractor IDs */
  contractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Department IDs */
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by document name */
  docName?: InputMaybe<Scalars['String']['input']>;
  /** Exclude Company IDs */
  excludeCompanyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Exclude Contractor IDs */
  excludeContractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Group IDs */
  groupIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Realization ID */
  id?: InputMaybe<Scalars['Int']['input']>;
  /** Filter only work days */
  onlyWorkDays?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period */
  periodType?: InputMaybe<Period>;
  /** Filter by Product IDs */
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  /** Filter by Section IDs */
  sectionIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type RealizationOutput = {
  __typename?: 'RealizationOutput';
  author?: Maybe<UserOutput>;
  authorId?: Maybe<Scalars['Int']['output']>;
  client?: Maybe<ClientOutput>;
  clientId?: Maybe<Scalars['Int']['output']>;
  contractor?: Maybe<ContractorOutput>;
  contractorId?: Maybe<Scalars['Int']['output']>;
  cost?: Maybe<Scalars['Float']['output']>;
  datePayment?: Maybe<Scalars['DateTime']['output']>;
  debit: Scalars['Float']['output'];
  department?: Maybe<DepartmentOutput>;
  departmentId?: Maybe<Scalars['Int']['output']>;
  docName?: Maybe<Scalars['String']['output']>;
  id: Scalars['BigInt']['output'];
  isPaid: Scalars['Boolean']['output'];
  onecId?: Maybe<Scalars['String']['output']>;
  period: Scalars['DateTime']['output'];
};

export type RealizationSummaryFilterInput = {
  authorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by clients (resolved to clientIds before query) */
  client?: InputMaybe<ClientFilterInput>;
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  excludeCompanyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  excludeContractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  groupBy?: InputMaybe<Array<GroupBy>>;
  groupIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Максимальная сумма по группе (HAVING sum <= maxSum) */
  maxSum?: InputMaybe<Scalars['Int']['input']>;
  /** Минимальная сумма по группе (HAVING sum >= minSum) */
  minSum?: InputMaybe<Scalars['Int']['input']>;
  onlyWorkDays?: InputMaybe<Scalars['Boolean']['input']>;
  /** Период явными датами [от, до] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period */
  periodType?: InputMaybe<Period>;
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  sectionIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by authors (resolved to authorIds before query) */
  user?: InputMaybe<UserFilterInput>;
};

export type RealizationSummaryFilterInputClientCtx = {
  authorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  brandIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  excludeCompanyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  excludeContractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  groupBy?: InputMaybe<Array<GroupBy>>;
  groupIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Максимальная сумма по группе (HAVING sum <= maxSum) */
  maxSum?: InputMaybe<Scalars['Int']['input']>;
  /** Минимальная сумма по группе (HAVING sum >= minSum) */
  minSum?: InputMaybe<Scalars['Int']['input']>;
  onlyWorkDays?: InputMaybe<Scalars['Boolean']['input']>;
  /** Период явными датами [от, до] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Период по enum (THIS_MONTH, PREV_WEEK и т.д.); при задании имеет приоритет над period */
  periodType?: InputMaybe<Period>;
  productIds?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  sectionIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by authors (resolved to authorIds before query) */
  user?: InputMaybe<UserFilterInput>;
};

export type RefundBrandResponsibleCreateInput = {
  brandId: Scalars['Int']['input'];
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  userId: Scalars['Int']['input'];
};

export type RefundBrandResponsibleOutput = {
  __typename?: 'RefundBrandResponsibleOutput';
  brand?: Maybe<BrandOutput>;
  brandId: Scalars['Int']['output'];
  fileIds: Array<Scalars['Int']['output']>;
  files?: Maybe<Array<FileOutput>>;
  id: Scalars['Int']['output'];
  user?: Maybe<UserOutput>;
  userId: Scalars['Int']['output'];
};

export type RefundBrandResponsibleUpdateInput = {
  brandId: Scalars['Int']['input'];
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  id: Scalars['Int']['input'];
  userId: Scalars['Int']['input'];
};

export type RefundDocumentOutput = {
  __typename?: 'RefundDocumentOutput';
  fileName: Scalars['String']['output'];
  filePath?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  refundBrandResponsibleId: Scalars['Int']['output'];
};

export type RefundRequestAttachmentRefInput = {
  fileName?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
};

export type RefundRequestChatAttachmentOutput = {
  __typename?: 'RefundRequestChatAttachmentOutput';
  filename: Scalars['String']['output'];
  filepath: Scalars['String']['output'];
  id: Scalars['Int']['output'];
};

export type RefundRequestChatMessageOutput = {
  __typename?: 'RefundRequestChatMessageOutput';
  attachments: Array<RefundRequestChatAttachmentOutput>;
  dateCreate: Scalars['DateTime']['output'];
  fileIds?: Maybe<Array<Scalars['Int']['output']>>;
  files?: Maybe<Array<FileOutput>>;
  id: Scalars['Int']['output'];
  isClient: Scalars['Boolean']['output'];
  isRead: Scalars['Boolean']['output'];
  refundRequestId: Scalars['RefundRequestId']['output'];
  text: Scalars['String']['output'];
  userId: Scalars['Int']['output'];
  userType: Scalars['String']['output'];
};

export type RefundRequestChatMessageSendInput = {
  fileIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  refundRequestId: Scalars['RefundRequestId']['input'];
  text: Scalars['String']['input'];
  viewerMode: RefundRequestViewerMode;
};

export type RefundRequestChatReadInput = {
  refundRequestId: Scalars['RefundRequestId']['input'];
  viewerMode: RefundRequestViewerMode;
};

export type RefundRequestContactInput = {
  fullName?: InputMaybe<Scalars['String']['input']>;
  fullNameRp?: InputMaybe<Scalars['String']['input']>;
  position?: InputMaybe<Scalars['String']['input']>;
  positionRp?: InputMaybe<Scalars['String']['input']>;
};

export type RefundRequestContractorInput = {
  code1c?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type RefundRequestCreateInput = {
  /** Данные формы (контрагент, контакт, документ, причина, товары) */
  formData: RefundRequestGenerateDocumentInput;
  otherAttachmentIds?: InputMaybe<Array<Scalars['String']['input']>>;
  otherAttachments?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  qualityAttachments?: InputMaybe<RefundRequestQualityAttachmentsInput>;
  recentRequestIds?: InputMaybe<Array<Scalars['RefundRequestId']['input']>>;
  returnLetterFileId?: InputMaybe<Scalars['String']['input']>;
  returnLetterFileName?: InputMaybe<Scalars['String']['input']>;
};

export type RefundRequestCreateOutput = {
  __typename?: 'RefundRequestCreateOutput';
  documentNumber: Scalars['String']['output'];
  id: Scalars['RefundRequestId']['output'];
  isDraft: Scalars['Boolean']['output'];
  statusId: Scalars['Int']['output'];
  uuid?: Maybe<Scalars['String']['output']>;
};

export type RefundRequestDocumentInput = {
  documentDate: Scalars['String']['input'];
  documentNumber: Scalars['String']['input'];
  realizationId?: InputMaybe<Scalars['BigInt']['input']>;
};

export type RefundRequestFilterInput = {
  contractorIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  customerIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  dateCreate?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  documentDate?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  excludeStatusIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  ids?: InputMaybe<Array<Scalars['RefundRequestId']['input']>>;
  isMy?: InputMaybe<Scalars['Boolean']['input']>;
  reasonIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  statusIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  uuid?: InputMaybe<Scalars['String']['input']>;
};

export type RefundRequestFindUpdsOutput = {
  __typename?: 'RefundRequestFindUpdsOutput';
  contacts: RefundRequestUpdContactsOutput;
  updDocuments: Array<RefundRequestUpdDocumentOutput>;
};

export type RefundRequestGenerateDocumentInput = {
  /** Идентификатор бренда (`prdt.brand.id`), обязателен для причины «Качество». */
  brandId?: InputMaybe<Scalars['Int']['input']>;
  contact: RefundRequestContactInput;
  contractor: RefundRequestContractorInput;
  document: RefundRequestDocumentInput;
  /** Дата в шапке исходящего письма («… от «N» месяца YYYY г.»). Если не задана — дата генерации файла; при генерации по сохранённой заявке подставляется дата создания заявки. */
  letterDate?: InputMaybe<Scalars['DateTime']['input']>;
  products: Array<RefundRequestProductInput>;
  qualitySubtype?: InputMaybe<RefundRequestQualitySubtype>;
  reasonId: Scalars['Int']['input'];
};

export type RefundRequestGenerateDocumentOutput = {
  __typename?: 'RefundRequestGenerateDocumentOutput';
  /** URL для скачивания архива документов (GET) */
  downloadUrl: Scalars['String']['output'];
};

export type RefundRequestOutput = {
  __typename?: 'RefundRequestOutput';
  account?: Maybe<AccountOutput>;
  bitrix?: Maybe<Scalars['JSON']['output']>;
  brand?: Maybe<BrandOutput>;
  brandId?: Maybe<Scalars['Int']['output']>;
  contactFullName: Scalars['String']['output'];
  contactFullNameRp?: Maybe<Scalars['String']['output']>;
  contactPosition?: Maybe<Scalars['String']['output']>;
  contactPositionRp?: Maybe<Scalars['String']['output']>;
  contractor?: Maybe<ContractorOutput>;
  contractorId?: Maybe<Scalars['Int']['output']>;
  customer?: Maybe<AccountOutput>;
  customerId?: Maybe<Scalars['Int']['output']>;
  dateCreate?: Maybe<Scalars['DateTime']['output']>;
  deliverToWarehouse?: Maybe<Scalars['Boolean']['output']>;
  documentDate?: Maybe<Scalars['DateTime']['output']>;
  documentNumber: Scalars['String']['output'];
  documentOriginDate?: Maybe<Scalars['DateTime']['output']>;
  documentOriginNumber?: Maybe<Scalars['String']['output']>;
  hasUnreadCustomerChat: Scalars['Boolean']['output'];
  id: Scalars['RefundRequestId']['output'];
  isDraft: Scalars['Boolean']['output'];
  products?: Maybe<Array<RefundRequestProductOutput>>;
  qty: Scalars['Float']['output'];
  qualitySubtype?: Maybe<RefundRequestQualitySubtype>;
  realization?: Maybe<RefundRequestRealizationOutput>;
  realizationAuthor?: Maybe<UserOutput>;
  realizationId?: Maybe<Scalars['BigInt']['output']>;
  realizationOnecId?: Maybe<Scalars['String']['output']>;
  reason?: Maybe<RefundRequestReasonOutput>;
  reasonId?: Maybe<Scalars['Int']['output']>;
  responsible?: Maybe<UserOutput>;
  status?: Maybe<RefundRequestStatusOutput>;
  statusId?: Maybe<Scalars['Int']['output']>;
  sumTotal: Scalars['Float']['output'];
  uuid?: Maybe<Scalars['String']['output']>;
};

export type RefundRequestProductInput = {
  article?: InputMaybe<Scalars['String']['input']>;
  brandId?: InputMaybe<Scalars['Int']['input']>;
  gtd?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  nomenclatureCode?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  productId?: InputMaybe<Scalars['BigInt']['input']>;
  qtyPurchased: Scalars['Int']['input'];
  qtyReturn: Scalars['Int']['input'];
};

export type RefundRequestProductOutput = {
  __typename?: 'RefundRequestProductOutput';
  gtd?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  nameFromDocument: Scalars['String']['output'];
  priceFromDocument: Scalars['Float']['output'];
  productId?: Maybe<Scalars['BigInt']['output']>;
  qty: Scalars['Float']['output'];
  refundRequestId: Scalars['RefundRequestId']['output'];
};

export type RefundRequestQualityAttachmentsInput = {
  afterInstallationDamagePhotos?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  afterInstallationMileagePhoto?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  afterInstallationOrderNarad?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  afterInstallationRelatedComponentPhotos?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  afterInstallationStoConclusion?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  afterInstallationVinPhoto?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  beforeInstallationArticlePhoto?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  beforeInstallationDamagePhotos?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  beforeInstallationPackagePhoto?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
};

/** Подтип причины возврата "Качество": до установки или после установки. */
export enum RefundRequestQualitySubtype {
  AfterInstallation = 'AFTER_INSTALLATION',
  BeforeInstallation = 'BEFORE_INSTALLATION'
}

export type RefundRequestRealizationOutput = {
  __typename?: 'RefundRequestRealizationOutput';
  id: Scalars['Int']['output'];
};

export type RefundRequestReasonOutput = {
  __typename?: 'RefundRequestReasonOutput';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type RefundRequestStatusOutput = {
  __typename?: 'RefundRequestStatusOutput';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type RefundRequestSubmitInput = {
  otherAttachments?: InputMaybe<Array<RefundRequestAttachmentRefInput>>;
  qualityAttachments?: InputMaybe<RefundRequestQualityAttachmentsInput>;
  recentRequestIds?: InputMaybe<Array<Scalars['RefundRequestId']['input']>>;
  refundRequestId: Scalars['RefundRequestId']['input'];
  returnLetterAttachment?: InputMaybe<RefundRequestAttachmentRefInput>;
};

export type RefundRequestUpdContactOutput = {
  __typename?: 'RefundRequestUpdContactOutput';
  fullName: Scalars['String']['output'];
  /** ФИО в родительном падеже (для шаблона письма) */
  fullNameRp: Scalars['String']['output'];
  fullNameShort?: Maybe<Scalars['String']['output']>;
  position: Scalars['String']['output'];
  /** Должность в родительном падеже (для шаблона) */
  positionRp: Scalars['String']['output'];
};

export type RefundRequestUpdContactsOutput = {
  __typename?: 'RefundRequestUpdContactsOutput';
  list: Array<RefundRequestUpdContactOutput>;
};

export type RefundRequestUpdDocumentOutput = {
  __typename?: 'RefundRequestUpdDocumentOutput';
  baseDocument?: Maybe<Scalars['String']['output']>;
  contractorCode: Scalars['String']['output'];
  contractorName: Scalars['String']['output'];
  directorFullName?: Maybe<Scalars['String']['output']>;
  directorPosition?: Maybe<Scalars['String']['output']>;
  documentDate: Scalars['String']['output'];
  documentNumber: Scalars['String']['output'];
  hasBase?: Maybe<Scalars['Boolean']['output']>;
  onecId?: Maybe<Scalars['String']['output']>;
  operationType?: Maybe<Scalars['String']['output']>;
  organization?: Maybe<Scalars['String']['output']>;
  products: RefundRequestUpdProductsOutput;
  realizationId?: Maybe<Scalars['BigInt']['output']>;
  recentRequestIds?: Maybe<Array<RefundRequestUpdRecentRequestIdOutput>>;
  sourceDocumentDate?: Maybe<Scalars['String']['output']>;
  sourceDocumentNumber?: Maybe<Scalars['String']['output']>;
};

export type RefundRequestUpdProductItemOutput = {
  __typename?: 'RefundRequestUpdProductItemOutput';
  article: Scalars['String']['output'];
  /** Идентификатор `prdt.brand` после сопоставления. */
  brandId?: Maybe<Scalars['Int']['output']>;
  /** Номер ГТД (таможенная декларация) */
  gtdNumber?: Maybe<Scalars['String']['output']>;
  manufacturer?: Maybe<Scalars['String']['output']>;
  manufacturerCode?: Maybe<Scalars['String']['output']>;
  nomenclatureCode: Scalars['String']['output'];
  nomenclatureName: Scalars['String']['output'];
  /** Ref_Key номенклатуры 1С — для сопоставления с каталогом ETS (`product_1c`). */
  nomenclatureRefKey?: Maybe<Scalars['String']['output']>;
  /** Артикул в 1С (как в УПД); для отображения. В заявку уходит article (каталог сайта). */
  onecArticle?: Maybe<Scalars['String']['output']>;
  price: Scalars['Float']['output'];
  /** Идентификатор `prdt.product` после сопоставления (может превышать 32-bit). */
  productId?: Maybe<Scalars['BigInt']['output']>;
  /** Количество по строке реализации (ТЧ или регистр «Товары организаций» при совпадении номенклатура+ГТД). Без вычета уже оформленных возвратов — остаток см. quantityAvailableForReturn. */
  quantity: Scalars['Float']['output'];
  /** Остаток к возврату: количество из УПД минус quantityReturnedRegister (не ниже 0). */
  quantityAvailableForReturn?: Maybe<Scalars['Float']['output']>;
  /** Суммарно уже возвращено по регистру накопления «Товары организаций» (1С) по этой реализации, номенклатуре и ГТД строки. */
  quantityReturnedRegister?: Maybe<Scalars['Float']['output']>;
  sum?: Maybe<Scalars['Float']['output']>;
  vat?: Maybe<Scalars['Float']['output']>;
};

export type RefundRequestUpdProductsOutput = {
  __typename?: 'RefundRequestUpdProductsOutput';
  list: Array<RefundRequestUpdProductItemOutput>;
};

export type RefundRequestUpdRecentRequestIdOutput = {
  __typename?: 'RefundRequestUpdRecentRequestIdOutput';
  date: Scalars['String']['output'];
  id: Scalars['RefundRequestId']['output'];
  uid: Scalars['String']['output'];
};

/** Режим просмотра/работы с возвратом на клиенте или в админке. */
export enum RefundRequestViewerMode {
  Client = 'CLIENT',
  Manager = 'MANAGER'
}

export type RetryPriceListUploadResult = {
  __typename?: 'RetryPriceListUploadResult';
  error?: Maybe<Scalars['String']['output']>;
  jobId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type RoleCreateInput = {
  /** Описание роли */
  description?: InputMaybe<Scalars['String']['input']>;
  /** Ключ роли (name) */
  name: Scalars['String']['input'];
  /** Приоритет сортировки */
  priority?: InputMaybe<Scalars['Int']['input']>;
  /** Название (лейбл) для отображения */
  title?: InputMaybe<Scalars['String']['input']>;
};

/** Роли для фронта, чтобы разграничить кто зашел клиент или сотрудник */
export enum RoleFront {
  Client = 'CLIENT',
  Manager = 'MANAGER'
}

export type RoleOutput = {
  __typename?: 'RoleOutput';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  moduleId: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  priority?: Maybe<Scalars['Int']['output']>;
  title?: Maybe<Scalars['String']['output']>;
};

export type SaleSummary = {
  __typename?: 'SaleSummary';
  author?: Maybe<UserOutput>;
  authorId?: Maybe<Scalars['Int']['output']>;
  brand?: Maybe<BrandOutput>;
  brandId?: Maybe<Scalars['Int']['output']>;
  client?: Maybe<ClientOutput>;
  clientId?: Maybe<Scalars['Int']['output']>;
  costsum: Scalars['Float']['output'];
  day?: Maybe<Scalars['String']['output']>;
  department?: Maybe<DepartmentOutput>;
  departmentId?: Maybe<Scalars['Int']['output']>;
  groupId?: Maybe<Scalars['Int']['output']>;
  margin: Scalars['Float']['output'];
  month?: Maybe<Scalars['String']['output']>;
  productId?: Maybe<Scalars['BigInt']['output']>;
  profit: Scalars['Float']['output'];
  section?: Maybe<SectionOutput>;
  sectionId?: Maybe<Scalars['Int']['output']>;
  sum: Scalars['Float']['output'];
  year?: Maybe<Scalars['String']['output']>;
};

export type SectionOutput = {
  __typename?: 'SectionOutput';
  headUser?: Maybe<UserBaseOutput>;
  id: Scalars['Int']['output'];
  parentId?: Maybe<Scalars['Int']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  users: Array<UserOutput>;
};

export type SendOfferRequestMessageInput = {
  audioFile?: InputMaybe<Scalars['Upload']['input']>;
  imageFile?: InputMaybe<Scalars['Upload']['input']>;
  offerRequestId: Scalars['Int']['input'];
  text?: InputMaybe<Scalars['String']['input']>;
};

export type SessionOutput = {
  __typename?: 'SessionOutput';
  accountId: Scalars['Int']['output'];
  deviceName?: Maybe<Scalars['String']['output']>;
  expiresAt: Scalars['DateTime']['output'];
  id: Scalars['Int']['output'];
  ip?: Maybe<Scalars['String']['output']>;
  tokenIssuedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type SettlementRowOutput = {
  __typename?: 'SettlementRowOutput';
  /** Остаток на начало */
  balance_beg?: Maybe<Scalars['Float']['output']>;
  /** Остаток на конец */
  balance_end?: Maybe<Scalars['Float']['output']>;
  /** Контрагент */
  company_name?: Maybe<Scalars['String']['output']>;
  /** Приход */
  credit1?: Maybe<Scalars['Float']['output']>;
  /** Дней просрочено */
  days_past_due?: Maybe<Scalars['Int']['output']>;
  /** Расход / Сумма реализации */
  debit?: Maybe<Scalars['Float']['output']>;
  /** Отсрочка (дней) */
  debt_payment_term?: Maybe<Scalars['Int']['output']>;
  /** Хоз. операция / Реализация */
  doc?: Maybe<Scalars['String']['output']>;
  /** Договор */
  dog_name?: Maybe<Scalars['String']['output']>;
  /** Срок оплаты */
  due_date?: Maybe<Scalars['DateTime']['output']>;
  /** ГДЗ — грядущая дебиторская задолженность */
  gdz?: Maybe<Scalars['Float']['output']>;
  /** ОДЗ — общая дебиторская задолженность */
  odz?: Maybe<Scalars['Float']['output']>;
  /** ПДЗ — просроченная дебиторская задолженность */
  pdz?: Maybe<Scalars['Float']['output']>;
  /** Дата операции */
  period?: Maybe<Scalars['DateTime']['output']>;
};

export type StatObjectDto = {
  __typename?: 'StatObjectDto';
  month1: Scalars['Int']['output'];
  month2: Scalars['Int']['output'];
  month3: Scalars['Int']['output'];
  month4: Scalars['Int']['output'];
  month5: Scalars['Int']['output'];
  month6: Scalars['Int']['output'];
};

export type StatRealIdsObjectDto = {
  __typename?: 'StatRealIdsObjectDto';
  month1: Array<Scalars['Int']['output']>;
  month2: Array<Scalars['Int']['output']>;
  month3: Array<Scalars['Int']['output']>;
  month4: Array<Scalars['Int']['output']>;
  month5: Array<Scalars['Int']['output']>;
  month6: Array<Scalars['Int']['output']>;
};

export type StatusDebtOutput = {
  __typename?: 'StatusDebtOutput';
  /** Описание */
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  /** Название */
  name?: Maybe<Scalars['String']['output']>;
  /** Приоритет */
  priority?: Maybe<Scalars['Int']['output']>;
};

export type StoPostOutput = {
  __typename?: 'StoPostOutput';
  code: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  responsibleName: Scalars['String']['output'];
  sortOrder: Scalars['Int']['output'];
};

export type StoRepairBoardOutput = {
  __typename?: 'StoRepairBoardOutput';
  allowCrossPostRepair: Scalars['Boolean']['output'];
  jobs: Array<StoRepairJobOutput>;
  posts: Array<StoPostOutput>;
};

export type StoRepairJobOutput = {
  __typename?: 'StoRepairJobOutput';
  arrivalToStoAt?: Maybe<Scalars['DateTime']['output']>;
  car: Scalars['String']['output'];
  colorId: Scalars['String']['output'];
  createdByUserId?: Maybe<Scalars['Int']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  dateModified: Scalars['DateTime']['output'];
  diagnosticDone: Scalars['Boolean']['output'];
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  needsReplan: Scalars['Boolean']['output'];
  repairApprovalExpiresAt?: Maybe<Scalars['DateTime']['output']>;
  repairConfirmedAt?: Maybe<Scalars['DateTime']['output']>;
  repairKanbanColumnId: Scalars['String']['output'];
  repairReservedAt?: Maybe<Scalars['DateTime']['output']>;
  stageDiagnostic?: Maybe<StoRepairStageOutput>;
  stageRepair?: Maybe<StoRepairStageOutput>;
};

export type StoRepairJobSaveInput = {
  arrivalToStoAt?: InputMaybe<Scalars['DateTime']['input']>;
  car: Scalars['String']['input'];
  colorId: Scalars['String']['input'];
  diagnosticDone: Scalars['Boolean']['input'];
  id: Scalars['String']['input'];
  name: Scalars['String']['input'];
  needsReplan: Scalars['Boolean']['input'];
  repairApprovalExpiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  repairConfirmedAt?: InputMaybe<Scalars['DateTime']['input']>;
  repairKanbanColumnId: Scalars['String']['input'];
  repairReservedAt?: InputMaybe<Scalars['DateTime']['input']>;
  stageDiagnostic?: InputMaybe<StoRepairStageInput>;
  stageRepair?: InputMaybe<StoRepairStageInput>;
};

export type StoRepairStageInput = {
  duration: Scalars['Int']['input'];
  postId: Scalars['String']['input'];
  startSlot: Scalars['Int']['input'];
  status: Scalars['String']['input'];
};

export type StoRepairStageOutput = {
  __typename?: 'StoRepairStageOutput';
  duration: Scalars['Int']['output'];
  postId: Scalars['String']['output'];
  startSlot: Scalars['Int']['output'];
  status: Scalars['String']['output'];
};

/** Тип наличия товара */
export enum StockType {
  CrossInPartner = 'CROSS_IN_PARTNER',
  CrossInStock = 'CROSS_IN_STOCK',
  NoOne = 'NO_ONE',
  ProductInPartner = 'PRODUCT_IN_PARTNER',
  ProductInStock = 'PRODUCT_IN_STOCK'
}

export type Subscription = {
  __typename?: 'Subscription';
  basketAdded: BasketAddedOutput;
  basketItemAdded: BasketItemAddedOutput;
  basketItemRemoved: BasketItemRemovedOutput;
  basketItemUpdated: BasketItemUpdatedOutput;
  basketRemoved: BasketRemovedOutput;
  offerRequestEvent: OfferRequestEventOutput;
  offerRequestItemChanged: OfferRequestItemChangedOutput;
  offerRequestMessageAdded: OfferRequestMessageOutput;
};


export type SubscriptionBasketAddedArgs = {
  accountId?: InputMaybe<Scalars['Int']['input']>;
};


export type SubscriptionBasketItemAddedArgs = {
  basketId?: InputMaybe<Scalars['Int']['input']>;
};


export type SubscriptionBasketItemRemovedArgs = {
  basketId?: InputMaybe<Scalars['Int']['input']>;
};


export type SubscriptionBasketItemUpdatedArgs = {
  basketId?: InputMaybe<Scalars['Int']['input']>;
};


export type SubscriptionBasketRemovedArgs = {
  accountId?: InputMaybe<Scalars['Int']['input']>;
};


export type SubscriptionOfferRequestEventArgs = {
  offerRequestId: Scalars['Int']['input'];
};


export type SubscriptionOfferRequestItemChangedArgs = {
  offerRequestId: Scalars['Int']['input'];
};


export type SubscriptionOfferRequestMessageAddedArgs = {
  offerRequestId: Scalars['Int']['input'];
};

export type TaskCommentOutput = {
  __typename?: 'TaskCommentOutput';
  dateCreate: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  taskId: Scalars['String']['output'];
  text?: Maybe<Scalars['String']['output']>;
  user?: Maybe<UserOutput>;
  userId: Scalars['Int']['output'];
};

export type TaskCreateForClientsInput = {
  accountIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  clientIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  companyIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  content?: InputMaybe<Scalars['String']['input']>;
  dateDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  responsibleForClient?: Scalars['Boolean']['input'];
  shortDescription?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
  userId?: InputMaybe<Scalars['Int']['input']>;
};

export type TaskCreateInput = {
  content?: InputMaybe<Scalars['String']['input']>;
  dateClose?: InputMaybe<Scalars['DateTime']['input']>;
  dateDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  dateStart: Scalars['DateTime']['input'];
  dateWaitEnd: Scalars['DateTime']['input'];
  entityId?: InputMaybe<Scalars['String']['input']>;
  entityTypeId?: InputMaybe<Scalars['Int']['input']>;
  forEveryClient?: InputMaybe<Scalars['Boolean']['input']>;
  groupId?: InputMaybe<Scalars['String']['input']>;
  ownerId?: InputMaybe<Scalars['Int']['input']>;
  priorityId?: InputMaybe<Scalars['Int']['input']>;
  shortDescription?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
  type?: InputMaybe<Scalars['String']['input']>;
  typeId: Scalars['Int']['input'];
};

export type TaskFilterInput = {
  /** true = только закрытые (dateClose не null), false = только открытые. Не передано = все. */
  closed?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by dateClose */
  dateClose?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by dateDeadline */
  dateDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by dateStart */
  dateStart?: InputMaybe<Scalars['DateTime']['input']>;
  /** Filter by Entity IDs */
  entityIds?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Filter by Entity Type IDs */
  entityTypeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Task IDs */
  ids?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Filter by Owner IDs */
  ownerIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by dateCreate period [from, to] */
  period?: InputMaybe<Array<Scalars['DateTime']['input']>>;
  /** Filter by Priority IDs */
  priorityIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by Type IDs */
  typeIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** true = только задачи где type (string) is null */
  typeNull?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by User IDs */
  userIds?: InputMaybe<Array<Scalars['Int']['input']>>;
};

export type TaskOutput = {
  __typename?: 'TaskOutput';
  clientName?: Maybe<Scalars['String']['output']>;
  comments: Array<TaskCommentOutput>;
  content?: Maybe<Scalars['String']['output']>;
  dateClose?: Maybe<Scalars['DateTime']['output']>;
  dateCreate: Scalars['DateTime']['output'];
  dateCreateTz?: Maybe<Scalars['DateTime']['output']>;
  dateDeadline?: Maybe<Scalars['DateTime']['output']>;
  dateDeadlineTz?: Maybe<Scalars['DateTime']['output']>;
  dateStart: Scalars['DateTime']['output'];
  dateWaitEnd: Scalars['DateTime']['output'];
  entityId?: Maybe<Scalars['String']['output']>;
  entityTypeId?: Maybe<Scalars['Int']['output']>;
  forEveryClient?: Maybe<Scalars['Boolean']['output']>;
  groupId?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  outOfDate: Scalars['Boolean']['output'];
  owner?: Maybe<UserOutput>;
  ownerId?: Maybe<Scalars['Int']['output']>;
  priorityId?: Maybe<Scalars['Int']['output']>;
  shortDescription?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  type?: Maybe<Scalars['String']['output']>;
  typeId: Scalars['Int']['output'];
  user: UserOutput;
  userId: Scalars['Int']['output'];
};

export type TaskUpdateInput = {
  content?: InputMaybe<Scalars['String']['input']>;
  dateClose?: InputMaybe<Scalars['DateTime']['input']>;
  dateDeadline?: InputMaybe<Scalars['DateTime']['input']>;
  dateStart?: InputMaybe<Scalars['DateTime']['input']>;
  dateWaitEnd?: InputMaybe<Scalars['DateTime']['input']>;
  entityId?: InputMaybe<Scalars['String']['input']>;
  entityTypeId?: InputMaybe<Scalars['Int']['input']>;
  forEveryClient?: InputMaybe<Scalars['Boolean']['input']>;
  groupId?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  ownerId?: InputMaybe<Scalars['Int']['input']>;
  priorityId?: InputMaybe<Scalars['Int']['input']>;
  shortDescription?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
  typeId?: InputMaybe<Scalars['Int']['input']>;
};

export type TypeServiceOutput = {
  __typename?: 'TypeServiceOutput';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  name?: Maybe<Scalars['String']['output']>;
};

export type UpdateOfferRequestInput = {
  status?: InputMaybe<Scalars['String']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateOfferRequestItemInput = {
  order?: InputMaybe<Scalars['Int']['input']>;
  quantity?: InputMaybe<Scalars['Int']['input']>;
};

export type UserBaseOutput = {
  __typename?: 'UserBaseOutput';
  active?: Maybe<Scalars['Boolean']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  photoFile?: Maybe<FileOutput>;
  photoFileId?: Maybe<Scalars['Int']['output']>;
  shortName?: Maybe<Scalars['String']['output']>;
};

export type UserCreateInput = {
  accessDepartments?: InputMaybe<Array<Scalars['Int']['input']>>;
  accountId?: InputMaybe<Scalars['Int']['input']>;
  active?: InputMaybe<Scalars['Boolean']['input']>;
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  isFake?: InputMaybe<Scalars['Boolean']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  name1c?: InputMaybe<Scalars['String']['input']>;
  phoneWork?: InputMaybe<Scalars['String']['input']>;
  phonesLinked?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  photoFileId?: InputMaybe<Scalars['Int']['input']>;
  position?: InputMaybe<Scalars['String']['input']>;
  roles?: InputMaybe<Array<Scalars['Int']['input']>>;
  secondName?: InputMaybe<Scalars['String']['input']>;
  sectionId?: InputMaybe<Scalars['Int']['input']>;
  showInContacts?: InputMaybe<Scalars['Boolean']['input']>;
  showInListManager?: InputMaybe<Scalars['Boolean']['input']>;
  showInMonitor?: InputMaybe<Scalars['Boolean']['input']>;
  userExts?: InputMaybe<Array<UserExtInput>>;
};

export type UserExtInput = {
  ext?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['Int']['input']>;
  providerId: Scalars['Int']['input'];
};

export type UserExtOutput = {
  __typename?: 'UserExtOutput';
  ext?: Maybe<Scalars['String']['output']>;
  id: Scalars['Int']['output'];
  provider?: Maybe<CallProviderOutput>;
  providerId?: Maybe<Scalars['Int']['output']>;
};

export type UserFilterInput = {
  /** Filter by active status */
  active?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by department IDs */
  departmentIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by user IDs */
  ids?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by fake status */
  isFake?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by head status: true — only heads (section.userHead), false — only non-heads, null — do not filter */
  isHead?: InputMaybe<Scalars['Boolean']['input']>;
  /** Filter by role IDs */
  roleIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by section IDs */
  sectionsIds?: InputMaybe<Array<Scalars['Int']['input']>>;
  /** Filter by show in contacts status */
  showInContacts?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UserOutput = {
  __typename?: 'UserOutput';
  accessDepartments?: Maybe<Array<DepartmentOutput>>;
  account?: Maybe<AccountOutput>;
  accountId?: Maybe<Scalars['Int']['output']>;
  active?: Maybe<Scalars['Boolean']['output']>;
  bitrixId?: Maybe<Scalars['Int']['output']>;
  department?: Maybe<DepartmentOutput>;
  departmentId?: Maybe<Scalars['Int']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  headUser?: Maybe<UserBaseOutput>;
  id: Scalars['Int']['output'];
  isFake?: Maybe<Scalars['Boolean']['output']>;
  lastName?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  name1c?: Maybe<Scalars['String']['output']>;
  phoneWork?: Maybe<Scalars['String']['output']>;
  phonesLinked?: Maybe<Array<Scalars['BigInt']['output']>>;
  photoFile?: Maybe<FileOutput>;
  photoFileId?: Maybe<Scalars['Int']['output']>;
  position?: Maybe<Scalars['String']['output']>;
  roles?: Maybe<Array<RoleOutput>>;
  secondName?: Maybe<Scalars['String']['output']>;
  section?: Maybe<SectionOutput>;
  sectionId?: Maybe<Scalars['Int']['output']>;
  shortName?: Maybe<Scalars['String']['output']>;
  showInContacts?: Maybe<Scalars['Boolean']['output']>;
  showInListManager?: Maybe<Scalars['Boolean']['output']>;
  showInMonitor?: Maybe<Scalars['Boolean']['output']>;
  userExts?: Maybe<Array<UserExtOutput>>;
};

export type UserTableFilterCreateInput = {
  dateSuggestType?: InputMaybe<Period>;
  dxState: Scalars['String']['input'];
  name: Scalars['String']['input'];
  shared?: InputMaybe<Scalars['Boolean']['input']>;
  tableName: Scalars['String']['input'];
};

export type UserTableFilterFilterInput = {
  shared?: InputMaybe<Scalars['Boolean']['input']>;
  tableName?: InputMaybe<Scalars['String']['input']>;
};

export type UserTableFilterOutput = {
  __typename?: 'UserTableFilterOutput';
  dateCreate: Scalars['DateTime']['output'];
  dateSuggestType?: Maybe<Period>;
  dxState: Scalars['String']['output'];
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  shared: Scalars['Boolean']['output'];
  tableName: Scalars['String']['output'];
  userId: Scalars['Int']['output'];
};

export type UserUpdateInput = {
  accessDepartments?: InputMaybe<Array<Scalars['Int']['input']>>;
  accountId?: InputMaybe<Scalars['Int']['input']>;
  active?: InputMaybe<Scalars['Boolean']['input']>;
  departmentId?: InputMaybe<Scalars['Int']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['Int']['input'];
  isFake?: InputMaybe<Scalars['Boolean']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  name1c?: InputMaybe<Scalars['String']['input']>;
  phoneWork?: InputMaybe<Scalars['String']['input']>;
  phonesLinked?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  photoFileId?: InputMaybe<Scalars['Int']['input']>;
  position?: InputMaybe<Scalars['String']['input']>;
  roles?: InputMaybe<Array<Scalars['Int']['input']>>;
  secondName?: InputMaybe<Scalars['String']['input']>;
  sectionId?: InputMaybe<Scalars['Int']['input']>;
  showInContacts?: InputMaybe<Scalars['Boolean']['input']>;
  showInListManager?: InputMaybe<Scalars['Boolean']['input']>;
  showInMonitor?: InputMaybe<Scalars['Boolean']['input']>;
  userExts?: InputMaybe<Array<UserExtInput>>;
};

export type WarehouseOrderReportFlatModel = {
  __typename?: 'WarehouseOrderReportFlatModel';
  avgWeight: Scalars['Int']['output'];
  docsInputQty: Scalars['Int']['output'];
  docsOutputQty: Scalars['Int']['output'];
  docsQty: Scalars['Int']['output'];
  groupValue?: Maybe<Scalars['String']['output']>;
  inputQty: Scalars['Int']['output'];
  inputQtyWeight: Scalars['Int']['output'];
  inputWeight: Scalars['Int']['output'];
  outputQty: Scalars['Int']['output'];
  outputQtyWeight: Scalars['Int']['output'];
  outputWeight: Scalars['Int']['output'];
  qty: Scalars['Int']['output'];
  qtyWeight: Scalars['Int']['output'];
  warehouseName: Scalars['String']['output'];
  weight: Scalars['Int']['output'];
};

/** status */
export enum Status {
  Failed = 'FAILED',
  Processing = 'PROCESSING',
  Success = 'SUCCESS'
}
