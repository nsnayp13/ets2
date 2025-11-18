import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContactsTabsComponent } from './contacts-tabs.component';
import { ApolloTestingModule } from 'apollo-angular/testing';

describe('ContactsTabsComponent', () => {
	let component: ContactsTabsComponent;
	let fixture: ComponentFixture<ContactsTabsComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ContactsTabsComponent, ApolloTestingModule],
		}).compileComponents();

		fixture = TestBed.createComponent(ContactsTabsComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
