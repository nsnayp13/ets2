export type CreateType<T> = Partial<Omit<T, 'id'>>;
export type UpdateType<T> = Partial<T>;
export type IDNumber = number;
export type IDString = string;
