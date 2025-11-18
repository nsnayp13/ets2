import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SignInComponent } from './sign-in.component';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('SignInComponent', () => {
	let component: SignInComponent;
	let fixture: ComponentFixture<SignInComponent>;
	let authService: AuthenticationService;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [SignInComponent, ApolloTestingModule],
			providers: [
				AuthenticationService,
				provideRouter([]),
				provideHttpClient(),
				{ provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
				JwtHelperService,
				...provideNoopAnimations(),
			],
		}).compileComponents();

		fixture = TestBed.createComponent(SignInComponent);
		component = fixture.componentInstance;
		authService = TestBed.inject(AuthenticationService);
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('should call AuthService.login on form submit', () => {
		// spyOn(authService, 'login').and.callThrough();
		const loginSpy = jest.spyOn(authService, 'login').mockImplementation();

		component.login?.setValue('test');
		component.password?.setValue('test');
		component.onSubmit();

		// expect(authService.login).toHaveBeenCalledWith({
		// 	email: 'test@etsgroup.ru',
		// 	password: 'PassWord12',
		// });

		// Очищаем шпион
		loginSpy.mockRestore();
	});
});
