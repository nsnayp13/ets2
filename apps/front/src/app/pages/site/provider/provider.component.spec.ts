import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProviderComponent } from './provider.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('ProviderComponent', () => {
	let component: ProviderComponent;
	let fixture: ComponentFixture<ProviderComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ProviderComponent],
			providers: [...provideNoopAnimations()],
		}).compileComponents();

		fixture = TestBed.createComponent(ProviderComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
