/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormControl } from '@angular/forms';
import { RightsPageComponent } from './rights-page.component';
import { NotificationToastService } from '@shared/services/notification-toast.service';

describe('RightsPageComponent - Roles', () => {
	let component: RightsPageComponent;
	let fixture: ComponentFixture<RightsPageComponent>;
	let mockNotificationService: Pick<NotificationToastService, 'addToast'>;
	let mockChangeDetectorRef: Pick<ChangeDetectorRef, 'markForCheck'>;

	const mockRoles = [
		{ id: 1, name: 'manager', title: 'Менеджер', moduleId: 5 },
		{ id: 2, name: 'rop', title: 'РОП', moduleId: 5 },
		{ id: 3, name: 'admin', title: 'Администратор', moduleId: 5 },
	];

	beforeEach(async () => {
		mockNotificationService = {
			addToast: jest.fn(),
		};

		mockChangeDetectorRef = {
			markForCheck: jest.fn(),
		};

		await TestBed.configureTestingModule({
			imports: [RightsPageComponent, ApolloTestingModule],
			providers: [
				{ provide: NotificationToastService, useValue: mockNotificationService },
				{ provide: ChangeDetectorRef, useValue: mockChangeDetectorRef },
				FormBuilder,
			],
		}).compileComponents();

		fixture = TestBed.createComponent(RightsPageComponent);
		component = fixture.componentInstance;

		// Мокируем методы загрузки данных, чтобы они не выполнялись в тестах
		jest.spyOn(component, 'loadUserRights').mockImplementation(jest.fn());
		jest.spyOn(component, 'loadUserRoles').mockImplementation(jest.fn());

		// Инициализируем роли для тестирования
		component.roles.set(mockRoles);

		// Устанавливаем selectedUserId в тестовое значение, чтобы эффект не очищал roleIds
		// Используем 1 как тестовое значение (не null)
		component.selectedUserId.set(1);
		component.form.patchValue({ userId: 1 });

		// Сначала запускаем detectChanges, чтобы эффекты выполнились
		fixture.detectChanges();

		// После того как эффекты выполнились, создаем FormArray для ролей
		// Очищаем массив перед добавлением
		component.roleIds.clear();
		mockRoles.forEach(() => {
			component.roleIds.push(new FormControl<boolean>(false));
		});

		// Убеждаемся, что roleIds инициализирован
		expect(component.roleIds.length).toBe(mockRoles.length);

		// Еще раз detectChanges, чтобы убедиться, что все стабильно
		fixture.detectChanges();

		// Проверяем, что roleIds все еще инициализирован после detectChanges
		expect(component.roleIds.length).toBe(mockRoles.length);
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	describe('getRoleName', () => {
		it('should return role title if available', () => {
			const role = { id: 1, name: 'manager', title: 'Менеджер', moduleId: 5 };
			expect(component.getRoleName(role)).toBe('Менеджер');
		});

		it('should return role name if title is not available', () => {
			const role = { id: 1, name: 'manager', moduleId: 5 };
			expect(component.getRoleName(role)).toBe('manager');
		});
	});

	describe('isRoleSelected', () => {
		it('should return false when role is not selected', () => {
			expect(component.roleIds.length).toBeGreaterThan(0);
			const control = component.roleIds.at(0);
			expect(control).toBeDefined();
			if (control) {
				control.setValue(false);
				expect(component.isRoleSelected(0)).toBe(false);
			}
		});

		it('should return true when role is selected', () => {
			expect(component.roleIds.length).toBeGreaterThan(0);
			const control = component.roleIds.at(0);
			expect(control).toBeDefined();
			if (control) {
				control.setValue(true);
				expect(component.isRoleSelected(0)).toBe(true);
			}
		});

		it('should return false for invalid index', () => {
			expect(component.isRoleSelected(999)).toBe(false);
		});
	});

	describe('toggleRole', () => {
		it('should toggle role from false to true', () => {
			expect(component.roleIds.length).toBeGreaterThan(0);
			const control = component.roleIds.at(0);
			expect(control).toBeDefined();
			if (control) {
				control.setValue(false);
				component.toggleRole(0);
				expect(control.value).toBe(true);
			}
		});

		it('should toggle role from true to false', () => {
			expect(component.roleIds.length).toBeGreaterThan(0);
			const control = component.roleIds.at(0);
			expect(control).toBeDefined();
			if (control) {
				control.setValue(true);
				component.toggleRole(0);
				expect(control.value).toBe(false);
			}
		});

		it('should not throw error for invalid index', () => {
			expect(() => component.toggleRole(999)).not.toThrow();
		});
	});

	describe('isAllRolesSelected', () => {
		it('should return false when no roles are selected', () => {
			component.roleIds.controls.forEach(control => control.setValue(false));
			expect(component.isAllRolesSelected()).toBe(false);
		});

		it('should return false when some roles are selected', () => {
			expect(component.roleIds.length).toBeGreaterThanOrEqual(3);
			const control0 = component.roleIds.at(0);
			const control1 = component.roleIds.at(1);
			const control2 = component.roleIds.at(2);
			expect(control0).toBeDefined();
			expect(control1).toBeDefined();
			expect(control2).toBeDefined();
			if (control0) control0.setValue(true);
			if (control1) control1.setValue(false);
			if (control2) control2.setValue(true);
			expect(component.isAllRolesSelected()).toBe(false);
		});

		it('should return true when all roles are selected', () => {
			// Убеждаемся, что у нас есть контролы
			expect(component.roleIds.length).toBeGreaterThan(0);

			// Устанавливаем все контролы в true
			component.roleIds.controls.forEach(control => {
				control.setValue(true);
				// Проверяем сразу после установки
				expect(control.value).toBe(true);
			});

			// Проверяем, что все контролы действительно установлены в true
			const allTrue = component.roleIds.controls.every(control => control.value === true);
			expect(allTrue).toBe(true);

			// Теперь проверяем isAllRolesSelected
			expect(component.isAllRolesSelected()).toBe(true);
		});

		it('should return false when roleIds array is empty', () => {
			component.roleIds.clear();
			expect(component.isAllRolesSelected()).toBe(false);
		});
	});

	describe('toggleAllRoles', () => {
		it('should select all roles when none are selected', () => {
			component.roleIds.controls.forEach(control => control.setValue(false));
			component.toggleAllRoles();
			component.roleIds.controls.forEach(control => {
				expect(control.value).toBe(true);
			});
		});

		it('should deselect all roles when all are selected', () => {
			component.roleIds.controls.forEach(control => control.setValue(true));
			component.toggleAllRoles();
			component.roleIds.controls.forEach(control => {
				expect(control.value).toBe(false);
			});
		});

		it('should select all roles when some are selected', () => {
			// Убеждаемся, что у нас есть хотя бы 3 контрола
			expect(component.roleIds.length).toBeGreaterThanOrEqual(3);

			const control0 = component.roleIds.at(0);
			const control1 = component.roleIds.at(1);
			const control2 = component.roleIds.at(2);

			expect(control0).toBeDefined();
			expect(control1).toBeDefined();
			expect(control2).toBeDefined();

			if (control0) control0.setValue(true);
			if (control1) control1.setValue(false);
			if (control2) control2.setValue(true);

			component.toggleAllRoles();
			component.roleIds.controls.forEach(control => {
				expect(control.value).toBe(true);
			});
		});
	});
});
