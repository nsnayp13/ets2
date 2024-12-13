export type UserResponse = {
  id: number,
  name: string,
  lastName: string,
  active: boolean,
}

export type UsersState = {
  id?: number;
  users: UserResponse[]
}
