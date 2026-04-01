/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { ContractorCreateFormComponent } from './contractor-create-form.component';
import { LoggerService } from '../../../../../core/services/logger.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';

describe('ContractorCreateFormComponent', () => {
	let fixture: ComponentFixture<ContractorCreateFormComponent>;
	let component: ContractorCreateFormComponent;
	const apolloMock = {
		mutate: jest.fn(),
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ContractorCreateFormComponent],
			providers: [
				{ provide: Apollo, useValue: apolloMock },
				{
					provide: LoggerService,
					useValue: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
				},
				{
					provide: NotificationToastService,
					useValue: { addToast: jest.fn() },
				},
			],
		}).compileComponents();

		fixture = TestBed.createComponent(ContractorCreateFormComponent);
		component = fixture.componentInstance;
		fixture.componentRef.setInput('componentProps', { clientId: 99 });
		fixture.detectChanges();
		jest.clearAllMocks();

		apolloMock.mutate.mockImplementationOnce(() => ({
			toPromise: async () => ({ data: { createContractor: { id: 5 } } }),
		}));
	});

	it('creates contractor and links it to current client', async () => {
		await component.createAndLinkContractor({ id: 5 } as never);

		expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
		const createCall = apolloMock.mutate.mock.calls[0][0];
		expect(createCall.variables.input).toBeDefined();
		expect(createCall.variables.input.clientId).toBe(99);
	});
});
