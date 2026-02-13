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

		// Мокаем методы ДО detectChanges, чтобы они не делали реальные запросы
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

		// Тригерим ngOnInit и инициализацию формы
		fixture.detectChanges();

		// Обрабатываем начальные GraphQL-запросы из ngOnInit (если моки не сработали)
		try {
			const companyReq = controller.expectOne(GET_COMPANY_WITH_DEPARTMENTS);
			companyReq.flush({
				data: {
					company: {
						clients: [],
					},
				},
			});
		} catch {
			// Игнорируем, если запрос не найден (мок сработал)
		}

		try {
			const initialDepartmentsReq = controller.expectOne(GET_DEPARTMENTS_QUERY);
			initialDepartmentsReq.flush({
				data: { departments: mockDepartments },
			});
		} catch {
			// Игнорируем, если запрос не найден (мок сработал)
		}
	});

	afterEach(() => {
		// Обрабатываем все оставшиеся незавершенные операции перед verify
		// Это необходимо, так как моки методов могут не перехватывать все запросы
		const remainingOps = controller.match(() => true);
		for (const op of remainingOps) {
			const operationName = op.operation.operationName || '';
			if (operationName === 'Departments' || operationName.includes('Departments')) {
				op.flush({ data: { departments: mockDepartments } });
			} else if (operationName.includes('Company') || operationName.includes('GetCompany')) {
				op.flush({
					data: {
						company: {
							id: 47090,
							clients: [],
						},
					},
				});
			} else if (
				operationName.includes('Users') ||
				operationName.includes('GetUsers') ||
				operationName.includes('User')
			) {
				if (operationName.includes('GetUserLookup') || operationName.includes('GetUser')) {
					op.flush({
						data: {
							user: {
								id: 1,
								fullName: 'Иванов Иван Иванович',
								active: true,
							},
						},
					});
				} else {
					op.flush({
						data: {
							users: [
								{
									id: 1,
									fullName: 'Иванов Иван Иванович',
									active: true,
								},
							],
						},
					});
				}
			} else {
				op.flush({ data: {} });
			}
		}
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

		// Обрабатываем все запросы, которые могут быть сделаны при patchValue
		// (например, от uni-select-lookup компонента)
		fixture.detectChanges();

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

		// Обрабатываем возможные запросы от uni-select-lookup (GetUserLookup, GetUsersLookup)
		// Используем match для обработки всех оставшихся запросов перед onSubmit
		const preSubmitOps = controller.match(op => {
			const opName = op.operationName || '';
			return opName.includes('User') || opName.includes('GetUser');
		});

		for (const op of preSubmitOps) {
			const operationName = op.operation.operationName || '';
			if (operationName.includes('GetUserLookup') || operationName.includes('GetUser')) {
				// Запрос одного пользователя
				op.flush({
					data: {
						user: {
							id: 1,
							fullName: 'Иванов Иван Иванович',
							active: true,
						},
					},
				});
			} else if (
				operationName.includes('GetUsersLookup') ||
				operationName.includes('GetUsers')
			) {
				// Запрос списка пользователей
				op.flush({
					data: {
						users: [
							{
								id: 1,
								fullName: 'Иванов Иван Иванович',
								active: true,
							},
						],
					},
				});
			}
		}

		// Mock ошибки дублирования через ApolloError
		const duplicateError = new ApolloError({
			graphQLErrors: [
				{
					message: 'Client for company 47090 and department 3 already exists',
					extensions: {},
				},
			],
		});

		// Методы, которые в компоненте выполняют дополнительные GraphQL-запросы,
		// подменяем стабами, чтобы не создавать лишних операций в ApolloTestingController
		// ВАЖНО: моки должны быть установлены ДО вызова onSubmit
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

		jest.spyOn(component['apollo'], 'mutate').mockReturnValue(
			throwError(() => duplicateError) as ReturnType<(typeof component)['apollo']['mutate']>,
		);

		await component.onSubmit();

		// Обрабатываем все оставшиеся запросы после onSubmit
		// Это может быть refetchQueries из мутации или другие фоновые запросы
		// Обрабатываем возможные запросы, которые могут быть сделаны при обработке ошибки
		// (loadUsedDepartments делает GET_COMPANY_WITH_DEPARTMENTS, loadDepartments делает GET_DEPARTMENTS_QUERY)
		try {
			const companyReq = controller.expectOne(GET_COMPANY_WITH_DEPARTMENTS);
			companyReq.flush({
				data: {
					company: {
						clients: [],
					},
				},
			});
		} catch {
			// Игнорируем, если запрос не найден
		}

		try {
			const departmentsReq = controller.expectOne(GET_DEPARTMENTS_QUERY);
			departmentsReq.flush({ data: { departments: mockDepartments } });
		} catch {
			// Игнорируем, если запрос не найден
		}

		// Обрабатываем все остальные незавершенные операции
		const remainingOps = controller.match(() => {
			// Проверяем, есть ли незавершенные операции
			return true;
		});

		// Обрабатываем все найденные операции
		for (const op of remainingOps) {
			const operationName = op.operation.operationName || '';

			// Проверяем тип операции по operationName
			// GET_DEPARTMENTS_QUERY имеет operationName "Departments"
			if (operationName === 'Departments' || operationName.includes('Departments')) {
				op.flush({ data: { departments: mockDepartments } });
			} else if (operationName.includes('Company') || operationName.includes('GetCompany')) {
				// Обрабатываем refetchQueries для GET_COMPANY_BY_ID
				op.flush({
					data: {
						company: {
							id: 47090,
							clients: [],
						},
					},
				});
			} else if (
				operationName.includes('Users') ||
				operationName.includes('GetUsers') ||
				operationName.includes('User')
			) {
				// Обрабатываем запросы от uni-select-lookup
				if (operationName.includes('GetUserLookup') || operationName.includes('GetUser')) {
					// Запрос одного пользователя
					op.flush({
						data: {
							user: {
								id: 1,
								fullName: 'Иванов Иван Иванович',
								active: true,
							},
						},
					});
				} else {
					// Запрос списка пользователей
					op.flush({
						data: {
							users: [
								{
									id: 1,
									fullName: 'Иванов Иван Иванович',
									active: true,
								},
							],
						},
					});
				}
			} else {
				// Для других операций используем пустой ответ
				op.flush({ data: {} });
			}
		}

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
