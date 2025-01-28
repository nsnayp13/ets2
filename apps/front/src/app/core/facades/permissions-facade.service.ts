import { UntilDestroy } from '@ngneat/until-destroy';
import { Injectable } from '@angular/core';

@UntilDestroy()
@Injectable({
	providedIn: 'root',
})
export class PermissionsFacadeService {
	// public permissions$: Observable<{ items: string[] }>;
  //
	// constructor(private readonly permissionsApiService: any) {
	// 	// this.permissions$ = this.permissionsApiService.getPermissionClient();
	// }
}
