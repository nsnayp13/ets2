/** удалить так как исп Apollo */
import { DefaultHttpUrlGenerator } from '@ngrx/data';
import { Injectable } from '@angular/core';

@Injectable()
export class CustomHttpUrlGeneratorService extends DefaultHttpUrlGenerator {
	constructor() {
		const pluralizer: any = (entityName: string) => `${entityName}s`;

		super(pluralizer);
		this.registerHttpResourceUrls({
			Clients: {
				entityResourceUrl: '/api/clients/test',
				collectionResourceUrl: '/api/clients/test',
			},
		});
	}
}
