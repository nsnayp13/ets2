import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SearchInputHistoryComponent } from './search-input-history.component';

describe('SearchInputHistoryComponent', () => {
	let component: SearchInputHistoryComponent;
	let fixture: ComponentFixture<SearchInputHistoryComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [SearchInputHistoryComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(SearchInputHistoryComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
