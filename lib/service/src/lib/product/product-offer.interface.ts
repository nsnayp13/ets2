export interface ProductOfferInterface {
	product: {
		id: number;
		oem: string;
		brand: string;
	};
	offers: any[]; // Будет определено в apps/back
	images: {
		id: number;
		path: string;
	}[];
	kits?: any[]; // Будет определено в apps/back
	alternatives?: any[]; // Будет определено в apps/back
	complexReplaces?: any[]; // Будет определено в apps/back
	associated?: any[]; // Будет определено в apps/back
}
