import { gql } from 'apollo-angular';

/**
 * GraphQL-запрос поиска товаров.
 * Используется в Header (поиск по query) и в OfferPage (поиск по query + brand).
 *
 * Параметры:
 * - query (обязательный) — строка поиска (артикул)
 * - brand (опциональный) — бренд для точного поиска
 * - type (опциональный) — тип поиска
 */
export const GET_PRODUCT_SEARCH = gql`
  query NEW_LayoutProductSearch($query: String!, $brand: String, $type: Float) {
    productSearch(query: $query, brand: $brand, type: $type) {
      id
      brand
      oem
      name
      department
      hitId
      hitKey
      total
      stockType
    }
  }
`;
