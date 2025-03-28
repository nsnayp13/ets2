interface IContact {
  name: string;
  photo: string;
  phone: string;
}

interface IAddress {
  street: string;
  schedule: string;
}

export interface ILocation {
  city: string;
  address: IAddress;
  contacts: IContact[];
  mapLinks: string;
}
