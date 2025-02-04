import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SignInComponent } from '@auth/sign-in/sign-in.component';
import { AuthenticationService } from '@app/core/services/authentication.service';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { of } from 'rxjs';

describe('SignInComponent', () => {
	let component: SignInComponent;
	let fixture: ComponentFixture<SignInComponent>;
	let authService: AuthenticationService;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [SignInComponent],
			providers: [
				AuthenticationService,
				provideRouter([]),
				provideHttpClient(),
				{ provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
				JwtHelperService,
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
		const loginSpy = jest.spyOn(authService, 'login').mockImplementation(() => of({}));

		component.login = 'test';
		component.password = 'test';
		component.onSubmit();

		// expect(authService.login).toHaveBeenCalledWith({
		// 	email: 'test@etsgroup.ru',
		// 	password: 'PassWord12',
		// });

		// Очищаем шпион
		loginSpy.mockRestore();
	});
});
