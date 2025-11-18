import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoyaltyPageComponent } from './loyalty-page.component';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

class ResizeObserverMock {
	observe(_target: Element) {
		// пусто — мок
	}
	unobserve(_target: Element) {
		// пусто — мок
	}
	disconnect() {
		// пусто — мок
	}
}

describe('LoyaltyPageComponent', () => {
	let component: LoyaltyPageComponent;
	let fixture: ComponentFixture<LoyaltyPageComponent>;

	(globalThis as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver =
		ResizeObserverMock;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [LoyaltyPageComponent, ApolloTestingModule],
			providers: [...provideNoopAnimations()],
		}).compileComponents();

		fixture = TestBed.createComponent(LoyaltyPageComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
