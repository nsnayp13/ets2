import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SanboxPageComponent } from './sanbox-page.component';

describe('SanboxPageComponent', () => {
	let component: SanboxPageComponent;
	let fixture: ComponentFixture<SanboxPageComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [SanboxPageComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(SanboxPageComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
