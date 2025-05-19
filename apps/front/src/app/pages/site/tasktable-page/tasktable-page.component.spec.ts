import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TasktablePageComponent } from './tasktable-page.component';

describe('TasktablePageComponent', () => {
	let component: TasktablePageComponent;
	let fixture: ComponentFixture<TasktablePageComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [TasktablePageComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(TasktablePageComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
