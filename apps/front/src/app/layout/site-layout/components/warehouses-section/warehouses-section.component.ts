import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { Apollo } from 'apollo-angular';
import { map, catchError, of } from 'rxjs';
import {
	GET_DEPARTMENTS_GEO_QUERY,
	DepartmentsGeoResponse,
} from '@app/shared/graphql/departments/departments.query';
import { GET_USERS } from '@app/shared/graphql/users/users.query';
import { UserOutput } from '@common/back-gql/graphql';
import { GlobalService } from '@common/global-service';
import { GeographyMapComponent } from '../geography-map/geography-map.component';

export type DepartmentGeo = DepartmentsGeoResponse['departmentsPublic'][number];

@UntilDestroy()
@Component({
	selector: 'ets-warehouses-section',
	standalone: true,
	imports: [CommonModule, GeographyMapComponent],
	template: `
		<section
			class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12"
		>
			<h3 class="text-xl font-black text-ets-heading md:text-2xl">
				Склады по всей России
			</h3>
			<div class="mt-2 h-1 w-10 rounded-full bg-ets-accent"></div>
			<p class="mt-3 text-sm text-[#3d4451]">
				Склады и офисы в крупных регионах России. Работаем с клиентами по всей
				стране.
			</p>

			<div class="mt-6 flex flex-wrap gap-2">
				@for (dept of departments; track dept.id) {
					<button
						type="button"
						(click)="selectedDepartmentId = dept.id"
						class="rounded-xl border px-4 py-2.5 text-sm font-semibold transition"
						[class.border-ets-accent]="selectedDepartmentId === dept.id"
						[class.bg-ets-accent]="selectedDepartmentId === dept.id"
						[class.text-white]="selectedDepartmentId === dept.id"
						[class.border-gray-200]="selectedDepartmentId !== dept.id"
						[class.bg-white]="selectedDepartmentId !== dept.id"
						[class.text-ets-heading]="selectedDepartmentId !== dept.id"
						[class.hover:border-ets-accent/80]="selectedDepartmentId !== dept.id"
					>
						{{ dept.title }}
					</button>
				}
			</div>

			@if (selectedDepartment; as dept) {
				<div class="mt-8 space-y-6">
					<div class="flex flex-wrap items-center gap-8">
						<div class="w-1/2 flex flex-col space-y-1">
							<h3 class="font-bold text-xl text-ets-heading">{{ dept.title }}</h3>
							@if (dept.address) {
								<p class="text-sm text-[#3d4451]" [innerHTML]="sanitizedHtml(dept.address)"></p>
							}
							@if (dept.telephone) {
								<a
									[href]="toTelHref(dept.telephone)"
									class="block text-xl font-bold text-ets-accent hover:text-ets-accent-hover"
								>
									{{ dept.telephone }}
								</a>
							}
							@if (dept.email) {
								<a
									[href]="'mailto:' + dept.email"
									class="block text-sm text-[#3d4451] hover:text-ets-accent"
								>
									{{ dept.email }}
								</a>
							}
							@if (dept.workTime) {
								<p class="text-xs text-gray-500">{{ dept.workTime }}</p>
							}
						</div>
						@if (dept.linkYaNavi || dept.linkYaMap) {
							<a
								[href]="dept.linkYaNavi || dept.linkYaMap || '#'"
								target="_blank"
								rel="noopener noreferrer"
								class="group inline-flex items-center gap-2 rounded-xl border-2 border-ets-dark bg-transparent px-5 py-2.5 text-sm font-semibold text-ets-dark transition hover:bg-ets-dark hover:text-white"
							>
								<svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
								</svg>
								Построить маршрут
								<span class="transition group-hover:translate-x-0.5">→</span>
							</a>
						}
					</div>

					@if (displayDepartmentUsers.length > 0) {
						<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							@for (user of displayDepartmentUsers; track user.id) {
								<div
									class="flex items-center gap-4 rounded-xl bg-white p-4 align-middle"
								>
									<img
										[src]="userPhotoUrl(user)"
										[alt]="userDisplayName(user)"
										class="h-20 w-20 shrink-0 rounded-full object-cover bg-gray-100 grayscale"
									/>
									<div class="min-w-0 flex-1">
										<p class="font-semibold text-ets-heading">{{ userDisplayName(user) }}</p>
										@if (user.email) {
											<a
												[href]="'mailto:' + user.email"
												class="mt-1 block text-sm text-[#3d4451] hover:text-ets-accent"
											>
												{{ user.email }}
											</a>
										}
									</div>
								</div>
							}
						</div>
					}
				</div>
			}

			<div class="mt-8 w-full overflow-hidden rounded-xl border border-gray-200/80">
				<ets-geography-map [cities]="departmentTitles" />
			</div>
		</section>
	`,
})
export class WarehousesSectionComponent implements OnInit {
	departments: DepartmentGeo[] = [];
	selectedDepartmentId = 1;
	usersByDepartment: Record<number, UserOutput[]> = {};
	readonly userUrlImg = inject(GlobalService).userImg;

	private readonly apollo = inject(Apollo);
	private readonly sanitizer = inject(DomSanitizer);

	sanitizedHtml(html: string): SafeHtml {
		return this.sanitizer.bypassSecurityTrustHtml(html);
	}

	ngOnInit(): void {
		this.apollo
			.query<DepartmentsGeoResponse>({ query: GET_DEPARTMENTS_GEO_QUERY })
			.pipe(
				map(res => res.data?.departmentsPublic ?? []),
				catchError(() => of([])),
			)
			.pipe(untilDestroyed(this))
			.subscribe(list => {
				this.departments = list;
				if (list.length > 0 && !list.some(d => d.id === this.selectedDepartmentId)) {
					this.selectedDepartmentId = list[0].id;
				}
			});

		this.apollo
			.query<{ users: UserOutput[] }>({
				query: GET_USERS,
				variables: {
					filter: { active: true, showInContacts: true },
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(res => res.data?.users ?? []),
				catchError(() => of([])),
			)
			.pipe(untilDestroyed(this))
			.subscribe(users => {
				const next: Record<number, UserOutput[]> = {};
				for (const u of users) {
					const deptId =
						u.departmentId ?? (u.department != null ? Number((u.department as { id?: number }).id) : null);
					if (deptId == null) continue;
					if (u.showInListManager === false) continue;
					next[deptId] = next[deptId] ?? [];
					next[deptId].push(u);
				}
				this.usersByDepartment = next;
			});
	}

	get departmentTitles(): string[] {
		return this.departments.map(d => d.title).filter((t): t is string => Boolean(t));
	}

	get selectedDepartment(): DepartmentGeo | undefined {
		return this.departments.find(d => d.id === this.selectedDepartmentId);
	}

	get selectedDepartmentUsers(): UserOutput[] {
		return this.usersByDepartment[this.selectedDepartmentId] ?? [];
	}

	private _displayUsersCache: { deptId: number; userIds: string; users: UserOutput[] } | null = null;
	get displayDepartmentUsers(): UserOutput[] {
		const users = this.selectedDepartmentUsers;
		if (!users.length) return [];
		const key = users.map(u => u.id).join(',');
		if (this._displayUsersCache?.deptId === this.selectedDepartmentId && this._displayUsersCache.userIds === key) {
			return this._displayUsersCache.users;
		}
		const shuffled = [...users].sort(() => Math.random() - 0.5);
		const result = shuffled.slice(0, 3);
		this._displayUsersCache = { deptId: this.selectedDepartmentId, userIds: key, users: result };
		return result;
	}

	userPhotoUrl(user: UserOutput): string {
		const accountId = user.accountId;
		if (accountId != null) return `${this.userUrlImg}${accountId}.jpg`;
		const path = (user as { photoFile?: { filepath?: string } }).photoFile?.filepath;
		if (path) return `https://api.etsgroup.ru/${path}`;
		return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Ccircle fill='%23e5e7eb' cx='32' cy='32' r='32'/%3E%3C/svg%3E";
	}

	userName(user: UserOutput): string {
		const n = [user.name, user.secondName].filter(Boolean).join(' ');
		return n || 'Сотрудник';
	}

	userDisplayName(user: UserOutput): string {
		const parts = [user.lastName, user.name].filter(Boolean).map(String);
		return parts.length ? parts.join(' ') : this.userName(user);
	}

	toTelHref(phone: string | number | null | undefined): string {
		if (phone == null || phone === '') return '#';
		return 'tel:' + String(phone).replace(/\D/g, '');
	}
}
