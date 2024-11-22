import { UserExt } from '@ets/types';

type UserExtSelectors = {
  userExt: UserExt[]
}

// export const selectUserExt = (state) => state.userExts
export const selectUserExt = (state: UserExt[]) => state ?? []
