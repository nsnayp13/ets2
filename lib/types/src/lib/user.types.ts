import {ID, IDNumber} from "./id.types";

export type UserFields = {
  name?: string,
  lastName?: string,
  active?: boolean
}

export type UserID = { id: IDNumber }

export type User = UserID & UserFields
