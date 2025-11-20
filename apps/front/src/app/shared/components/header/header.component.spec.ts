import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { ApolloTestingModule } from 'apollo-angular/testing';
import {
	LucideAngularModule,
	User,
	ChevronDown,
	ShoppingCart,
	LogOut,
	FileText,
	Contact,
	Search,
	Gift,
	FileUser,
	SlidersHorizontal,
	MonitorCog,
	ChartNoAxesCombined,
	BookText,
	ListTodo,
} from 'lucide-angular';

describe('HeaderComponent', () => {
	let component: HeaderComponent;
	let fixture: ComponentFixture<HeaderComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [
				HeaderComponent, // Standalone компонент
				HttpClientTestingModule, // Подключаем HttpClient для сервисов
				ApolloTestingModule,
				LucideAngularModule.pick({
					User,
					ChevronDown,
					ShoppingCart,
					LogOut,
					FileText,
					Contact,
					Search,
					Gift,
					FileUser,
					SlidersHorizontal,
					MonitorCog,
					ChartNoAxesCombined,
					BookText,
					ListTodo,
				}),
			],
			providers: [
				provideRouter([]), // Мок маршрутов
				JwtHelperService,
				{ provide: JWT_OPTIONS, useValue: {} },
			],
		}).compileComponents();

		fixture = TestBed.createComponent(HeaderComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
