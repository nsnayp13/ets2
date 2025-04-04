interface IAddress {
  street: string;
  warehouse: string;
  office: string;
  navigatorLink: string;
  phone: string;
  email: string;
  schedule: string;
  qr: string;
}

export interface ILocation {
  city: string;
  address: Partial<IAddress>;
  managers: IManagers[];
  mapLinks: string;
}

export interface IManagers {
  name: string;
  src: string;
  phone: string;
  email: string;
}
