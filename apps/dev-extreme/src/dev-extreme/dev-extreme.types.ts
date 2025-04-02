import {DxDataGridTypes} from "devextreme-angular/ui/data-grid";

export type UserExtResponse = {
  id?: number
  userId: number,
  providerId: number,
  ext: string
}

export type UserExtsState = {
  id?: number;
  userExts: UserExtResponse[]
}

export type ChangeData = {
  data: UserExtResponse,
  key: number,
  type?: string,
}

export interface ICustomDisplayExpr {
  id?: number,
  active: boolean,
  lastName: string,
  name: string,
}

export interface ISavingEventExt extends Event {
  detail: DxDataGridTypes.SavingEvent
  cancel: boolean,
  promise: Promise<void>
}
