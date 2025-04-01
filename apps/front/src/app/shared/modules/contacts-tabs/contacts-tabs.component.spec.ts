import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContactsTabsComponent } from './contacts-tabs.component';

describe('ContactsTabsComponent', () => {
	let component: ContactsTabsComponent;
	let fixture: ComponentFixture<ContactsTabsComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ContactsTabsComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(ContactsTabsComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
