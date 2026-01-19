import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { ClientMeetsComponent } from './client-meets.component';

describe('ClientMeetsComponent', () => {
	let component: ClientMeetsComponent;
	let fixture: ComponentFixture<ClientMeetsComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ClientMeetsComponent, ApolloTestingModule],
		}).compileComponents();

		fixture = TestBed.createComponent(ClientMeetsComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('should format date in ru-RU locale', () => {
		const rawDate = '2024-01-15';
		const formatted = component.formatDate(rawDate);

		// В русской локали ожидаем формат ДД.ММ.ГГГГ
		expect(formatted).toBe('15.01.2024');
	});
});
