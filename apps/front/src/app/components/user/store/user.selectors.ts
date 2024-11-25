import { User } from '@ets/types';

type UserSelectors = {
  user: User[]
}

export const selectUser = (state: any) => state ?? []
