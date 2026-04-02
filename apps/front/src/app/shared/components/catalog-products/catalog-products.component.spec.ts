import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CatalogProductsComponent } from './catalog-products.component';

describe('CatalogProductsComponent', () => {
	let component: CatalogProductsComponent;
	let fixture: ComponentFixture<CatalogProductsComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [CatalogProductsComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(CatalogProductsComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('applies styleClass on root container', () => {
		fixture.componentRef.setInput('styleClass', 'bg-lime-100 rounded-sm');
		fixture.detectChanges();

		const root = fixture.nativeElement.querySelector('.w-full.p-2') as HTMLElement;
		expect(root.classList.contains('bg-lime-100')).toBe(true);
		expect(root.classList.contains('rounded-sm')).toBe(true);
	});
});
