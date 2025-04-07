export type UserResponse = {
  id: number,
  name: string,
  lastName: string,
  active: boolean,
  headId?: number | null,
  partnerId?: number | null,
}

export type UsersState = {
  id?: number;
  users: UserResponse[]
}
