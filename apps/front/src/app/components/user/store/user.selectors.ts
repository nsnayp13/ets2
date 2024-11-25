import { User, UserExt } from '@ets/types';

type UserSelectors = {
  userExt: UserExt[]
}

export const selectUser = (state: any) => state ?? []
