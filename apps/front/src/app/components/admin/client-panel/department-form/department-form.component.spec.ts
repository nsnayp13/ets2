/* eslint-env jest */
import { afterEach } from '@jest/globals';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';
import { ApolloError } from '@apollo/client/core';
import { DepartmentFormComponent } from './department-form.component';
import { LoggerService } from '../../../../core/services/logger.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { CompanyService } from '../services/company.service';
import { GET_DEPARTMENTS_QUERY } from '../../../../shared/graphql/departments/departments.query';
import { GET_COMPANY_WITH_DEPARTMENTS } from '../graphql/move-contractor.graphql';
import { GET_USERS_CONSTRAINT_QUERY } from '../../../../shared/graphql/users/users-constraint.query';
import { throwError } from 'rxjs';

describe('DepartmentFormComponent - duplicate department', () => {
	let component: DepartmentFormComponent;
	let fixture: ComponentFixture<DepartmentFormComponent>;
	let controller: ApolloTestingController;
	let mockLoggerService: Pick<LoggerService, 'error' | 'info'>;
	let mockNotificationService: Pick<NotificationToastService, 'addToast'>;
	let mockCompanyService: Pick<CompanyService, 'refetch'>;

	const mockDepartments = [
		{ id: 1, title: 'Москва' },
		{ id: 2, title: 'Санкт-Петербург' },
		{ id: 3, title: 'Казань' },
		{ id: 4, title: 'Новосибирск' },
	];

	beforeEach(async () => {
		mockLoggerService = {
			error: jest.fn(),
			info: jest.fn(),
		};
		mockNotificationService = {
			addToast: jest.fn(),
		};
		mockCompanyService = {
			refetch: jest.fn(),
		};

		await TestBed.configureTestingModule({
			imports: [DepartmentFormComponent, ApolloTestingModule],
			providers: [
				{ provide: LoggerService, useValue: mockLoggerService },
				{ provide: NotificationToastService, useValue: mockNotificationService },
				{ provide: CompanyService, useValue: mockCompanyService },
			],
		}).compileComponents();

		fixture = TestBed.createComponent(DepartmentFormComponent);
		component = fixture.componentInstance;
		controller = TestBed.inject(ApolloTestingController);
		component.companyId = 47090;
		// Тригерим ngOnInit и инициализацию формы
		fixture.detectChanges();

		// Обрабатываем начальные GraphQL-запросы из ngOnInit
		const companyReq = controller.expectOne(GET_COMPANY_WITH_DEPARTMENTS);
		companyReq.flush({
			data: {
				company: {
					clients: [],
				},
			},
		});

		const initialDepartmentsReq = controller.expectOne(GET_DEPARTMENTS_QUERY);
		initialDepartmentsReq.flush({
			data: { departments: mockDepartments },
		});
	});

	afterEach(() => {
		controller.verify();
	});

	it('should handle duplicate department error and exclude it from list', async () => {
		// Setup: имитируем уже использованные подразделения и доступные варианты
		component['usedDepartmentIds'] = new Set([1, 2]);
		component.departments = [
			{ value: 3, label: 'Казань' },
			{ value: 4, label: 'Новосибирск' },
		];
		component.responsibles = [{ value: 1, label: 'Иванов Иван Иванович' }];

		component.form.patchValue({ departmentId: 3, responsibleId: 1 });

		// Mock запроса за пользователями при смене подразделения
		const usersReq = controller.expectOne(GET_USERS_CONSTRAINT_QUERY);
		usersReq.flush({
			data: {
				users: [
					{
						id: 1,
						fullName: 'Иванов Иван Иванович',
					},
				],
			},
		});

		// Mock ошибки дублирования через ApolloError
		const duplicateError = new ApolloError({
			graphQLErrors: [
				{
					message: 'Client for company 47090 and department 3 already exists',
					extensions: {},
				},
			],
		});

		jest.spyOn(component['apollo'], 'mutate').mockReturnValue(
			throwError(() => duplicateError) as ReturnType<(typeof component)['apollo']['mutate']>,
		);

		// Методы, которые в компоненте выполняют дополнительные GraphQL-запросы,
		// подменяем стабами, чтобы не создавать лишних операций в ApolloTestingController
		jest.spyOn(
			component as unknown as { loadDepartments: () => Promise<void> },
			'loadDepartments',
		).mockResolvedValue();

		jest.spyOn(
			component as unknown as {
				loadUsedDepartments: (forceNetwork?: boolean) => Promise<void>;
			},
			'loadUsedDepartments',
		).mockResolvedValue();

		await component.onSubmit();

		// Проверяем, что подразделение добавлено в список использованных
		expect(component.usedDepartmentIds.has(3)).toBe(true);
		expect(mockNotificationService.addToast).toHaveBeenCalledWith(
			'Для этой компании уже существует клиент с выбранным подразделением. Выберите другое подразделение.',
			'error',
		);
		expect(component.form.get('departmentId')?.value).toBeNull();
		expect(component.isSaving).toBe(false); // Форма не заблокирована
	});
});
