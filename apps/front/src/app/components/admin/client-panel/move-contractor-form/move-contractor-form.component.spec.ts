/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { MoveContractorFormComponent } from './move-contractor-form.component';
import { LoggerService } from '../../../../core/services/logger.service';
import { CompanyService } from '../services/company.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';

describe('MoveContractorFormComponent', () => {
	let fixture: ComponentFixture<MoveContractorFormComponent>;
	let component: MoveContractorFormComponent;
	const apolloMock = {
		query: jest.fn(),
		mutate: jest.fn(),
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [MoveContractorFormComponent],
			providers: [
				{ provide: Apollo, useValue: apolloMock },
				{
					provide: LoggerService,
					useValue: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
				},
				{
					provide: CompanyService,
					useValue: { refetch: jest.fn() },
				},
				{
					provide: NotificationToastService,
					useValue: { addToast: jest.fn() },
				},
			],
		}).compileComponents();

		fixture = TestBed.createComponent(MoveContractorFormComponent);
		component = fixture.componentInstance;
	});

	it('calls account move mutation for account entity', async () => {
		apolloMock.mutate.mockImplementation((args: { mutation: unknown }) => ({
			toPromise: async () => {
				const name = String(args.mutation ?? '');
				if (name.includes('moveAccountToClient')) {
					return { data: { moveAccountToClient: { id: 1, accountId: 10, clientId: 2 } } };
				}
				return { data: {} };
			},
		}));

		component.accountId = 10;
		component.selectedTargetClientId.set(2);
		component.selectedTargetCompany.set({ id: 200, name: 'Target' });
		component.selectedTargetDepartment.set(1);

		await component.saveMoveContractor();

		expect(apolloMock.mutate).toHaveBeenCalled();
		const firstCall = apolloMock.mutate.mock.calls[0][0];
		expect(firstCall.variables).toEqual({ accountId: 10, clientId: 2 });
	});
});
