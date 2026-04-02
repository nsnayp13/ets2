import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { CatalogTreeComponent } from './catalog-tree.component';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { Splitter } from 'primeng/splitter';
import { TreeComponent as LibTree } from '@ui/components/tree/tree.component';
import { PanZoomComponent } from '@ui/components/pan-zoom/pan-zoom.component';
import { CatalogProductsComponent } from '../../components/catalog-products/catalog-products.component';

describe('CatalogTreeComponent', () => {
	let component: CatalogTreeComponent;
	let fixture: ComponentFixture<CatalogTreeComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [CatalogTreeComponent, ApolloTestingModule],
		}).compileComponents();

		fixture = TestBed.createComponent(CatalogTreeComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('applies styleClass to root wrapper for background/layout utilities', () => {
		fixture.componentRef.setInput('styleClass', 'bg-amber-100 rounded-md p-2');
		fixture.detectChanges();

		const root = fixture.nativeElement.querySelector('.ets-catalog-tree') as HTMLElement;
		expect(root).toBeTruthy();
		expect(root.classList.contains('bg-amber-100')).toBe(true);
		expect(root.classList.contains('rounded-md')).toBe(true);
		expect(root.classList.contains('p-2')).toBe(true);
	});

	it('forwards styleClass only to p-splitter styleClass', () => {
		fixture.componentRef.setInput('styleClass', 'bg-slate-200');
		fixture.detectChanges();

		const splitterDe = fixture.debugElement.query(By.directive(Splitter));
		expect(splitterDe).toBeTruthy();
		const splitter = splitterDe.componentInstance as Splitter;
		expect(splitter.styleClass).toBe('bg-slate-200');
		expect(splitter.panelStyleClass).toBeUndefined();
	});

	it('merges styleClass with default tree classes on lib-tree', () => {
		fixture.componentRef.setInput('styleClass', 'bg-blue-50');
		fixture.componentRef.setInput('treeStyleClass', '');
		fixture.detectChanges();

		const treeDe = fixture.debugElement.query(By.directive(LibTree));
		expect(treeDe).toBeTruthy();
		const tree = treeDe.componentInstance as LibTree;
		expect(tree.styleClass).toContain('w-full');
		expect(tree.styleClass).toContain('p-0!');
		expect(tree.styleClass).toContain('bg-blue-50');
	});

	it('uses only default lib-tree classes when styleClass is empty', () => {
		fixture.componentRef.setInput('styleClass', '');
		fixture.componentRef.setInput('treeStyleClass', '');
		fixture.detectChanges();

		expect(component.resolvedLibTreeStyleClass()).toBe('w-full p-0!');
		const treeDe = fixture.debugElement.query(By.directive(LibTree));
		expect((treeDe.componentInstance as LibTree).styleClass).toBe('w-full p-0!');
	});

	it('treeStyleClass overrides global styleClass for lib-tree', () => {
		fixture.componentRef.setInput('styleClass', 'bg-red-500');
		fixture.componentRef.setInput('treeStyleClass', 'bg-cyan-100');
		fixture.detectChanges();

		const tree = fixture.debugElement.query(By.directive(LibTree))
			.componentInstance as LibTree;
		expect(tree.styleClass).toContain('bg-cyan-100');
		expect(tree.styleClass).not.toContain('bg-red-500');
		expect(tree.styleClass).toContain('w-full');
	});

	it('forwards catalogProductsStyleClass to ets-catalog-products root', () => {
		fixture.componentRef.setInput('catalogProductsStyleClass', 'bg-violet-50 rounded');
		fixture.detectChanges();

		const products = fixture.debugElement.query(By.directive(CatalogProductsComponent))
			.componentInstance as CatalogProductsComponent;
		expect(products.styleClass).toBe('bg-violet-50 rounded');
		const root = fixture.debugElement.query(By.css('ets-catalog-products .w-full.p-2'));
		expect(root.nativeElement.classList.contains('bg-violet-50')).toBe(true);
	});

	it('forwards panZoomStyleClass to lib-pan-zoom frame', () => {
		fixture.componentRef.setInput('panZoomStyleClass', 'bg-orange-50');
		fixture.detectChanges();

		const panZoomDe = fixture.debugElement.query(By.directive(PanZoomComponent));
		expect(panZoomDe).toBeTruthy();
		expect((panZoomDe.componentInstance as PanZoomComponent).styleClass()).toBe('bg-orange-50');
		const frame = panZoomDe.query(By.css('.pan-zoom-frame'));
		expect(frame.nativeElement.classList.contains('bg-orange-50')).toBe(true);
	});

	it('applies style classes from componentProps (popup mode)', () => {
		fixture.componentRef.setInput('componentProps', {
			treeStyleClass: 'bg-rose-50',
			catalogProductsStyleClass: 'bg-cyan-50',
			panZoomStyleClass: 'bg-lime-50',
		});
		fixture.detectChanges();

		const tree = fixture.debugElement.query(By.directive(LibTree)).componentInstance as LibTree;
		expect(tree.styleClass).toContain('bg-rose-50');

		const products = fixture.debugElement.query(By.directive(CatalogProductsComponent))
			.componentInstance as CatalogProductsComponent;
		expect(products.styleClass).toContain('bg-cyan-50');

		const panZoom = fixture.debugElement.query(By.directive(PanZoomComponent))
			.componentInstance as PanZoomComponent;
		expect(panZoom.styleClass()).toBe('bg-lime-50');
	});

	it('supports another styleClass variant (stone palette) on root', () => {
		fixture.componentRef.setInput('styleClass', 'bg-stone-100 border border-stone-200 p-4');
		fixture.detectChanges();

		const root = fixture.nativeElement.querySelector('.ets-catalog-tree') as HTMLElement;
		expect(root.classList.contains('bg-stone-100')).toBe(true);
		expect(root.classList.contains('border')).toBe(true);
		expect(root.classList.contains('border-stone-200')).toBe(true);
		expect(root.classList.contains('p-4')).toBe(true);
	});
});
