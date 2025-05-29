import { Apollo } from 'apollo-angular';
import { Injectable } from '@angular/core';
import { GET_PROFILE } from './profile.query';

@Injectable({ providedIn: 'root' })
export class ProfileGraphqlService {
	constructor(private apollo: Apollo) {}

	getProfile() {
		return this.apollo.watchQuery({ query: GET_PROFILE }).valueChanges;
	}
}
