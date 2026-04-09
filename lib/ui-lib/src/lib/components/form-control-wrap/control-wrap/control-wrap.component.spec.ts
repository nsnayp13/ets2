import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ControlWrapComponent } from './control-wrap.component';

describe('ControlWrapComponent', () => {
	let fixture: ComponentFixture<ControlWrapComponent>;
	let component: ControlWrapComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ControlWrapComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(ControlWrapComponent);
		component = fixture.componentInstance;
		component.label = 'Тестовое поле';
		component.errors = null;
	});

	it('should create', () => {
		fixture.detectChanges();
		expect(component).toBeTruthy();
	});

	it('shows required indicator by default for required fields', () => {
		component.required = true;
		component.hideRequiredIndicator = false;

		fixture.detectChanges();

		const indicator = fixture.nativeElement.querySelector('.required-indicator');
		expect(indicator).toBeTruthy();
		expect(indicator.textContent.trim()).toBe('!');
	});

	it('hides required indicator when hideRequiredIndicator is true', () => {
		component.required = true;
		component.hideRequiredIndicator = true;

		fixture.detectChanges();

		const indicator = fixture.nativeElement.querySelector('.required-indicator');
		expect(indicator).toBeFalsy();
	});

	it('hides required error message by default', () => {
		component.errors = { required: true };

		fixture.detectChanges();

		const messagesText = fixture.nativeElement.querySelector('.messages')?.textContent ?? '';
		expect(messagesText).not.toContain('обязательное поле');
	});

	it('shows required error message when hideRequiredErrorMessage is false', () => {
		component.errors = { required: true };
		component.hideRequiredErrorMessage = false;

		fixture.detectChanges();

		const messagesText = fixture.nativeElement.querySelector('.messages')?.textContent ?? '';
		expect(messagesText).toContain('обязательное поле');
	});

	it('hides generic "Обязательное поле" error message by default', () => {
		component.errors = { customRequired: 'Обязательное поле' };

		fixture.detectChanges();

		const messagesText = fixture.nativeElement.querySelector('.messages')?.textContent ?? '';
		expect(messagesText).not.toContain('Обязательное поле');
	});

	it('shows generic "Обязательное поле" error message when hideRequiredErrorMessage is false', () => {
		component.errors = { customRequired: 'Обязательное поле' };
		component.hideRequiredErrorMessage = false;

		fixture.detectChanges();

		const messagesText = fixture.nativeElement.querySelector('.messages')?.textContent ?? '';
		expect(messagesText).toContain('Обязательное поле');
	});

});
