import { Apollo } from 'apollo-angular';
import { Injectable } from '@angular/core';
import { GET_USERS } from './users.query';

@Injectable({ providedIn: 'root' })
export class PartnerGraphqlService {
	constructor(private apollo: Apollo) {}

	getUsers() {
		return this.apollo.watchQuery({ query: GET_USERS }).valueChanges;
	}
}
