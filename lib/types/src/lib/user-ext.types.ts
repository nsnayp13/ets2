import { IDNumber } from './id.types';

export type UserExtFields = {
  user: UserExtID,
  provider?: UserExtID,
  ext?: string
}

export type UserExtID = { id: IDNumber }

export type UserExt = UserExtID & UserExtFields


