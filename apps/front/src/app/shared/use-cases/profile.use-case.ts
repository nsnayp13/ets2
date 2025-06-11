import { Injectable } from '@angular/core';
import { ProfileGraphqlService } from '../graphql/profile/profile.graphql';

@Injectable({ providedIn: 'root' })
export class ProfileUseCase {
	constructor(private service: ProfileGraphqlService) {}

	public execute() {
		return this.service.getProfile();
	}
}
