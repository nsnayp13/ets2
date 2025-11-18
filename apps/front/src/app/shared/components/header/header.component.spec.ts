import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { ApolloTestingModule } from 'apollo-angular/testing';

describe('HeaderComponent', () => {
	let component: HeaderComponent;
	let fixture: ComponentFixture<HeaderComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [
				HeaderComponent, // Standalone компонент
				HttpClientTestingModule, // Подключаем HttpClient для сервисов
				ApolloTestingModule,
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
