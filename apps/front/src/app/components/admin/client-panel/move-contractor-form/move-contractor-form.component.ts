import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	inject,
	Input,
	Output,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ScrollPanel } from 'primeng/scrollpanel';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { LoggerService } from '../../../../core/services/logger.service';
import { CompanyService } from '../services/company.service';
import { DepartmentOutput } from '@common/back-gql/graphql';
import {
	GET_CLIENT_WITH_COMPANY,
	GET_COMPANY_WITH_DEPARTMENTS,
	MOVE_ACCOUNT_TO_CLIENT,
	MOVE_ADDRESS_TO_CLIENT,
	MOVE_CONTACT_TO_CLIENT,
	MOVE_CONTRACTOR_TO_CLIENT,
	GetClientWithCompanyResponse,
	GetCompanyWithDepartmentsResponse,
	MoveAccountToClientResponse,
	MoveAccountToClientVariables,
	MoveAddressToClientResponse,
	MoveAddressToClientVariables,
	MoveContactToClientResponse,
	MoveContactToClientVariables,
	MoveContractorToClientResponse,
	MoveContractorToClientVariables,
} from '../graphql/move-contractor.graphql';
import { GET_COMPANY_BY_ID } from '../graphql/company.graphql';

/** Тип переносимой сущности (узла дерева) */
export type MoveEntityType = 'account' | 'contractor' | 'address' | 'contact';

@Component({
	selector: 'ets-move-contractor-form',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ScrollPanel,
		ButtonModule,
		SelectModule,
		ButtonComponent,
		FormActionsComponent,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
	],
	templateUrl: './move-contractor-form.component.html',
	styleUrl: './move-contractor-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MoveContractorFormComponent {
	/** Передаётся ровно один из идентификаторов в зависимости от типа узла */
	@Input() accountId: number | null = null;
	@Input() contractorId: number | null = null;
	@Input() addressId: number | null = null;
	@Input() contactId: number | null = null;
	@Input() entityLabel?: string;
	@Input() currentCompanyId: number | null = null;

	@Output() closed = new EventEmitter<void>();
	@Output() saved = new EventEmitter<void>();

	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly companyService = inject(CompanyService);

	moveContractorLink = '';
	selectedTargetCompany = signal<{ id: number; name: string } | null>(null);
	selectedTargetDepartment = signal<number | null>(null);
	availableDepartments = signal<DepartmentOutput[]>([]);
	isLoadingCompany = signal(false);
	isSavingMove = signal(false);
	selectedTargetClientId = signal<number | null>(null);
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, string | number | null> = {};

	/** Тип переносимой сущности по переданным ID */
	get entityType(): MoveEntityType | null {
		if (this.contractorId != null) return 'contractor';
		if (this.accountId != null) return 'account';
		if (this.addressId != null) return 'address';
		if (this.contactId != null) return 'contact';
		return null;
	}

	/** Есть ли хотя бы один переданный ID */
	get hasEntityId(): boolean {
		return this.entityType != null;
	}

	/** Поддерживается ли сохранение переноса на бэкенде */
	get canSaveMove(): boolean {
		return this.entityType != null;
	}

	/** Заголовок типа сущности для отображения */
	get entityTypeTitle(): string {
		switch (this.entityType) {
			case 'account':
				return 'Регистрация';
			case 'contractor':
				return 'Контрагент';
			case 'address':
				return 'Адрес';
			case 'contact':
				return 'Контакт';
			default:
				return 'Сущность';
		}
	}

	parseLinkInfo(link: string): { clientId: number | null; companyId: number | null } {
		if (!link?.trim()) return { clientId: null, companyId: null };
		let clientId: number | null = null;
		let companyId: number | null = null;
		try {
			const url = new URL(link);
			const pathMatch = url.pathname.match(/\/admin\/client\/(\d+)/i);
			if (pathMatch?.[1]) {
				const id = parseInt(pathMatch[1], 10);
				if (!isNaN(id)) clientId = id;
			}
			const companyIdParam = url.searchParams.get('companyId');
			if (companyIdParam) {
				const id = parseInt(companyIdParam, 10);
				if (!isNaN(id)) companyId = id;
			}
		} catch {
			const clientMatch = link.match(/\/admin\/client\/(\d+)/i);
			if (clientMatch?.[1]) {
				const id = parseInt(clientMatch[1], 10);
				if (!isNaN(id)) clientId = id;
			}
			const companyMatch = link.match(/companyId[=:](\d+)/i);
			if (companyMatch?.[1]) {
				const id = parseInt(companyMatch[1], 10);
				if (!isNaN(id)) companyId = id;
			}
		}
		return { clientId, companyId };
	}

	async loadCompanyFromLink(): Promise<void> {
		const link = this.moveContractorLink?.trim();
		if (!link) {
			this.selectedTargetCompany.set(null);
			this.availableDepartments.set([]);
			this.selectedTargetDepartment.set(null);
			this.selectedTargetClientId.set(null);
			return;
		}
		const { clientId, companyId } = this.parseLinkInfo(link);

		if (clientId) {
			this.isLoadingCompany.set(true);
			try {
				const clientResult = await this.apollo
					.query<GetClientWithCompanyResponse>({
						query: GET_CLIENT_WITH_COMPANY,
						variables: { id: clientId },
						fetchPolicy: 'network-only',
					})
					.toPromise();
				if (clientResult?.data?.client) {
					const client = clientResult.data.client;
					const clientCompanyId = client.companyId;
					const clientDepartmentId = client.departmentId;
					this.selectedTargetClientId.set(client.id);
					if (clientCompanyId) {
						const companyResult = await this.apollo
							.query<GetCompanyWithDepartmentsResponse>({
								query: GET_COMPANY_WITH_DEPARTMENTS,
								variables: { id: clientCompanyId },
								fetchPolicy: 'network-only',
							})
							.toPromise();
						if (companyResult?.data?.company) {
							const company = companyResult.data.company;
							this.selectedTargetCompany.set({
								id: company.id,
								name: company.name ?? '',
							});
							const departmentsMap = new Map<number, DepartmentOutput>();
							if (company.clients) {
								for (const c of company.clients) {
									if (c.department?.id) {
										departmentsMap.set(c.department.id, {
											id: c.department.id,
											title: c.department.title ?? '',
										});
									}
								}
							}
							this.availableDepartments.set(Array.from(departmentsMap.values()));
							if (clientDepartmentId) this.selectedTargetDepartment.set(clientDepartmentId);
						}
					}
				} else {
					this.logger.warn('[MoveContractorForm] Client not found:', clientId);
					this.selectedTargetCompany.set(null);
					this.availableDepartments.set([]);
					this.selectedTargetDepartment.set(null);
					this.selectedTargetClientId.set(null);
				}
			} catch (error) {
				this.logger.error('[MoveContractorForm] Error loading client:', error);
				this.selectedTargetCompany.set(null);
				this.availableDepartments.set([]);
				this.selectedTargetDepartment.set(null);
				this.selectedTargetClientId.set(null);
			} finally {
				this.isLoadingCompany.set(false);
			}
			return;
		}

		if (companyId) {
			this.isLoadingCompany.set(true);
			try {
				const result = await this.apollo
					.query<GetCompanyWithDepartmentsResponse>({
						query: GET_COMPANY_WITH_DEPARTMENTS,
						variables: { id: companyId },
						fetchPolicy: 'network-only',
					})
					.toPromise();
				if (result?.data?.company) {
					const company = result.data.company;
					this.selectedTargetCompany.set({
						id: company.id,
						name: company.name ?? '',
					});
					const departmentsMap = new Map<number, DepartmentOutput>();
					if (company.clients) {
						for (const client of company.clients) {
							if (client.department?.id) {
								departmentsMap.set(client.department.id, {
									id: client.department.id,
									title: client.department.title ?? '',
								});
							}
						}
					}
					this.availableDepartments.set(Array.from(departmentsMap.values()));
				} else {
					this.selectedTargetCompany.set(null);
					this.availableDepartments.set([]);
				}
			} catch (error) {
				this.logger.error('[MoveContractorForm] Error loading company:', error);
				this.selectedTargetCompany.set(null);
				this.availableDepartments.set([]);
			} finally {
				this.isLoadingCompany.set(false);
			}
			return;
		}

		this.logger.warn('[MoveContractorForm] Could not parse clientId or companyId from link:', link);
		this.selectedTargetCompany.set(null);
		this.availableDepartments.set([]);
		this.selectedTargetDepartment.set(null);
		this.selectedTargetClientId.set(null);
	}

	onMoveContractorLinkChange(): void {
		this.loadCompanyFromLink();
	}

	onDepartmentSelect(departmentId: number | null): void {
		this.selectedTargetDepartment.set(departmentId);
		if (this.selectedTargetClientId() && departmentId) {
			const company = this.selectedTargetCompany();
			if (!company) {
				this.selectedTargetClientId.set(null);
				return;
			}
			this.apollo
				.query<GetCompanyWithDepartmentsResponse>({
					query: GET_COMPANY_WITH_DEPARTMENTS,
					variables: { id: company.id },
					fetchPolicy: 'cache-first',
				})
				.subscribe({
					next: result => {
						if (result?.data?.company?.clients) {
							const client = result.data.company.clients.find(
								c => c.departmentId === departmentId,
							);
							this.selectedTargetClientId.set(client ? client.id : null);
						}
					},
					error: error => {
						this.logger.error('[MoveContractorForm] Error loading client for department:', error);
						this.selectedTargetClientId.set(null);
					},
				});
		} else if (!departmentId) {
			this.selectedTargetClientId.set(null);
		} else {
			const company = this.selectedTargetCompany();
			if (!company) {
				this.selectedTargetClientId.set(null);
				return;
			}
			this.apollo
				.query<GetCompanyWithDepartmentsResponse>({
					query: GET_COMPANY_WITH_DEPARTMENTS,
					variables: { id: company.id },
					fetchPolicy: 'cache-first',
				})
				.subscribe({
					next: result => {
						if (result?.data?.company?.clients) {
							const client = result.data.company.clients.find(
								c => c.departmentId === departmentId,
							);
							this.selectedTargetClientId.set(client ? client.id : null);
						}
					},
					error: error => {
						this.logger.error('[MoveContractorForm] Error loading client for department:', error);
						this.selectedTargetClientId.set(null);
					},
				});
		}
	}

	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	hasFieldsInEditMode(): boolean {
		return Object.values(this.fieldEditModes).some(isEdit => isEdit === true);
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			if (fieldName === 'moveContractorLink') {
				this.originalValues[fieldName] = this.moveContractorLink;
			}
			if (fieldName === 'selectedTargetDepartment') {
				this.originalValues[fieldName] = this.selectedTargetDepartment();
			}
		}
		this.fieldEditModes[fieldName] = isEdit;
	}

	onFieldCancel(fieldName: 'moveContractorLink' | 'selectedTargetDepartment'): void {
		if (fieldName === 'moveContractorLink') {
			this.moveContractorLink = (this.originalValues[fieldName] as string) ?? '';
			this.onMoveContractorLinkChange();
		}
		if (fieldName === 'selectedTargetDepartment') {
			this.onDepartmentSelect((this.originalValues[fieldName] as number | null) ?? null);
		}
		this.fieldEditModes[fieldName] = false;
	}

	getLinkDisplayValue(): string {
		return this.moveContractorLink?.trim() || '';
	}

	getDepartmentDisplayValue(): string {
		const selected = this.selectedTargetDepartment();
		if (!selected) {
			return '';
		}
		return (
			this.availableDepartments().find(item => item.id === selected)?.title ??
			String(selected)
		);
	}

	async saveMoveContractor(): Promise<void> {
		if (!this.canSaveMove) {
			this.logger.warn('[MoveContractorForm] Save is not supported for current entity type');
			return;
		}
		const clientId = this.selectedTargetClientId();
		if (!clientId) {
			this.logger.warn('[MoveContractorForm] Client ID is required');
			return;
		}
		const targetCompanyId = this.selectedTargetCompany()?.id;
		const entityType = this.entityType;
		this.logger.info('[MoveContractorForm] Starting entity move:', {
			entityType,
			toClientId: clientId,
			fromCompanyId: this.currentCompanyId,
			toCompanyId: targetCompanyId,
		});
		this.isSavingMove.set(true);
		try {
			const refetchQueries = [
				...(targetCompanyId
					? [
							{
								query: GET_COMPANY_BY_ID,
								variables: { id: targetCompanyId },
								fetchPolicy: 'network-only' as const,
							},
						]
					: []),
				...(this.currentCompanyId
					? [
							{
								query: GET_COMPANY_BY_ID,
								variables: { id: this.currentCompanyId },
								fetchPolicy: 'network-only' as const,
							},
						]
					: []),
			];

			let moved = false;
			if (entityType === 'contractor' && this.contractorId != null) {
				const result = await this.apollo
					.mutate<MoveContractorToClientResponse, MoveContractorToClientVariables>({
						mutation: MOVE_CONTRACTOR_TO_CLIENT,
						variables: { contractorId: this.contractorId, clientId },
						fetchPolicy: 'network-only',
						refetchQueries,
						awaitRefetchQueries: true,
					})
					.toPromise();
				moved = !!result?.data?.moveContractorToClient;
			} else if (entityType === 'account' && this.accountId != null) {
				const result = await this.apollo
					.mutate<MoveAccountToClientResponse, MoveAccountToClientVariables>({
						mutation: MOVE_ACCOUNT_TO_CLIENT,
						variables: { accountId: this.accountId, clientId },
						fetchPolicy: 'network-only',
						refetchQueries,
						awaitRefetchQueries: true,
					})
					.toPromise();
				moved = !!result?.data?.moveAccountToClient;
			} else if (entityType === 'address' && this.addressId != null) {
				const result = await this.apollo
					.mutate<MoveAddressToClientResponse, MoveAddressToClientVariables>({
						mutation: MOVE_ADDRESS_TO_CLIENT,
						variables: { addressId: this.addressId, clientId },
						fetchPolicy: 'network-only',
						refetchQueries,
						awaitRefetchQueries: true,
					})
					.toPromise();
				moved = !!result?.data?.moveAddressToClient;
			} else if (entityType === 'contact' && this.contactId != null) {
				const result = await this.apollo
					.mutate<MoveContactToClientResponse, MoveContactToClientVariables>({
						mutation: MOVE_CONTACT_TO_CLIENT,
						variables: { contactId: this.contactId, clientId },
						fetchPolicy: 'network-only',
						refetchQueries,
						awaitRefetchQueries: true,
					})
					.toPromise();
				moved = !!result?.data?.moveContactToClient;
			}

			if (moved) {
				this.logger.info('[MoveContractorForm] Entity moved successfully');
				this.moveContractorLink = '';
				this.selectedTargetCompany.set(null);
				this.selectedTargetDepartment.set(null);
				this.availableDepartments.set([]);
				this.selectedTargetClientId.set(null);
				if (this.currentCompanyId) await this.companyService.refetch();
				this.saved.emit();
				this.closed.emit();
			}
		} catch (error) {
			this.logger.error('[MoveContractorForm] Error moving entity:', error);
		} finally {
			this.isSavingMove.set(false);
		}
	}

	onClose(): void {
		this.moveContractorLink = '';
		this.selectedTargetCompany.set(null);
		this.selectedTargetDepartment.set(null);
		this.availableDepartments.set([]);
		this.selectedTargetClientId.set(null);
		this.closed.emit();
	}
}
