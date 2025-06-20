export type IDstring = string;
export type IDNumber = number;
//export type ID<T> = typeof Pick<T, 'id'>
export type ID<T> = T extends { id: infer U } ? U : never;
