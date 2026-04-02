/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { AddressCreateFormComponent } from './address-create-form.component';
import { LoggerService } from '../../../../../core/services/logger.service';
import { CompanyService } from '../../services/company.service';

describe('AddressCreateFormComponent', () => {
	let fixture: ComponentFixture<AddressCreateFormComponent>;
	let component: AddressCreateFormComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AddressCreateFormComponent],
			providers: [
				{ provide: Apollo, useValue: { mutate: jest.fn(), query: jest.fn() } },
				{
					provide: LoggerService,
					useValue: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
				},
				{ provide: CompanyService, useValue: { addAddressToClient: jest.fn() } },
			],
		}).compileComponents();

		fixture = TestBed.createComponent(AddressCreateFormComponent);
		component = fixture.componentInstance;
		fixture.componentRef.setInput('componentProps', { clientId: 101 });
	});

	it('builds create input with required clientId', () => {
		(component as unknown as { addressInput: { set: (v: string) => void } }).addressInput.set(
			'ул. Пушкина, 1',
		);
		(component as unknown as { cityInputText: { set: (v: string) => void } }).cityInputText.set(
			'Москва',
		);

		const input = (
			component as unknown as {
				buildCreateInput: () => { clientId?: number } | null;
			}
		).buildCreateInput();

		expect(input).toBeTruthy();
		expect(input?.clientId).toBe(101);
	});
});
