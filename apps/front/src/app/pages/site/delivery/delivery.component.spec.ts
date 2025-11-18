import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeliveryComponent } from './delivery.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ApolloTestingModule } from 'apollo-angular/testing';

describe('DeliveryComponent', () => {
	let component: DeliveryComponent;
	let fixture: ComponentFixture<DeliveryComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [DeliveryComponent, ApolloTestingModule],
			providers: [provideNoopAnimations()],
		}).compileComponents();

		fixture = TestBed.createComponent(DeliveryComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
