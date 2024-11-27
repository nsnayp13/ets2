import { IDNumber } from '../id.types';

export type UserExtFields = {
  userId?: UserExtID,
  providerId?: UserExtID,
  ext: string
}

export type UserExtID = { id: IDNumber }

export type UserExt = UserExtID & UserExtFields

export interface userExtResponseInterface {
  userExt: UserExt;
}

