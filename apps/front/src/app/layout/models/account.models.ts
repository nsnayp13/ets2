/**
 * AccountDetail — основная модель аккаунта, хранимая в AccountStore.
 * Re-export из общего GraphQL-пакета.
 */
export type { AccountDetail } from '@common/back-gql/graphql';

/**
 * Ключ аккаунта для localStorage и URL hash.
 * - `my_account` — собственный аккаунт пользователя
 * - `account_<id>` — чужой аккаунт (клиент менеджера)
 */
export type AccountKey = 'my_account' | `account_${number}`;

/**
 * Формирует accountKey по id аккаунта.
 * Если accountId совпадает с defaultAccountId из профиля — это свой аккаунт.
 */
export function buildAccountKey(accountId: number, defaultAccountId: number): AccountKey {
  return accountId === defaultAccountId ? 'my_account' : `account_${accountId}`;
}
