/* eslint-env jest */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormActionsComponent } from './form-actions.component';

describe('FormActionsComponent', () => {
	let fixture: ComponentFixture<FormActionsComponent>;
	let component: FormActionsComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [FormActionsComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(FormActionsComponent);
		component = fixture.componentInstance;
	});

	it('shows save only by default', () => {
		fixture.detectChanges();
		const buttons = fixture.debugElement.queryAll(By.css('lib-button'));
		expect(buttons.length).toBe(1);
	});

	it('shows add button when showAdd=true', () => {
		component.showAdd = true;
		fixture.detectChanges();
		const buttons = fixture.debugElement.queryAll(By.css('lib-button'));
		expect(buttons.length).toBe(2);
	});

	it('emits save event', () => {
		const spy = jest.spyOn(component.save, 'emit');
		component.onSave();
		expect(spy).toHaveBeenCalled();
	});

	it('emits add event', () => {
		const spy = jest.spyOn(component.add, 'emit');
		component.onAdd();
		expect(spy).toHaveBeenCalled();
	});

	it('emits cancel and reset events', () => {
		const cancelSpy = jest.spyOn(component.cancel, 'emit');
		const resetSpy = jest.spyOn(component.reset, 'emit');
		component.onCancel();
		component.onReset();
		expect(cancelSpy).toHaveBeenCalled();
		expect(resetSpy).toHaveBeenCalled();
	});
});

