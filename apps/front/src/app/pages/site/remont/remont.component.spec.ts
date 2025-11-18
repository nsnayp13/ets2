import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RemontComponent } from './remont.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('RemontComponent', () => {
	let component: RemontComponent;
	let fixture: ComponentFixture<RemontComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [RemontComponent],
			providers: [provideNoopAnimations()],
		}).compileComponents();

		fixture = TestBed.createComponent(RemontComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
