/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { AccountFormComponent } from './account-form.component';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';
import { PhoneEmailValidationService } from '../services/phone-email-validation.service';

describe('AccountFormComponent', () => {
	let fixture: ComponentFixture<AccountFormComponent>;
	let component: AccountFormComponent;
	const apolloMock = {
		query: jest.fn().mockReturnValue(of({ data: { account: null } })),
		mutate: jest.fn().mockReturnValue(of({ data: { createAccount: { id: 123 } } })),
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AccountFormComponent],
			providers: [
				{ provide: Apollo, useValue: apolloMock },
				{
					provide: NotificationToastService,
					useValue: { addToast: jest.fn() },
				},
				{
					provide: LoggerService,
					useValue: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
				},
				{
					provide: UserSignalStore,
					useValue: { user: () => ({ componentRights: [] }) },
				},
				{
					provide: PhoneEmailValidationService,
					useValue: {
						emailTakenValidator: () => () => of(null),
						phoneTakenValidator: () => () => of(null),
						normalizePhone: (value: string) => value,
					},
				},
			],
		}).compileComponents();

		fixture = TestBed.createComponent(AccountFormComponent);
		component = fixture.componentInstance;
		jest.clearAllMocks();
	});

	it('applies clientId from componentProps on init', () => {
		component.componentProps = { clientId: 77 };
		fixture.detectChanges();

		expect(component.accountForm.get('clientId')?.value).toBe(77);
	});

	it('uses clientId on create save', () => {
		component.componentProps = { clientId: 88 };
		fixture.detectChanges();
		component.accountForm.patchValue({
			id: null,
			clientId: 88,
			email: 'test@example.com',
		});

		component.onSave();

		expect(apolloMock.mutate).toHaveBeenCalled();
		const call = apolloMock.mutate.mock.calls[0][0];
		expect(call.variables.input.clientId).toBe(88);
	});
});
