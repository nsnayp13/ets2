import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_, CREATE_, UPDATE_, DELETE_ } from '../.graphql';
import { Partner } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class Service {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_ }).valueChanges;
	}

	get() {
		return this.apollo
			.watchQuery<{ indicateNameQuery: Partner[] }>({
				query: GET_,
			})
			.valueChanges.pipe(
				map(result => {
					console.log('GraphQL result service', result.data.partners);
					return result.data.indicateNameQuery;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_, variables: { id } });
	}
}
