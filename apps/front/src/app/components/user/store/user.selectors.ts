import { User, UserExt } from '@ets/types';

type UserSelectors = {
  userExt: UserExt[]
}

// export const selectUserExt = (state) => state.userExts
// export const selectUserExt = (state: UserExt[]) => state ?? []
export const selectUser = (state: any) => state ?? []
