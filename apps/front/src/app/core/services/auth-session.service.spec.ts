import { AuthSessionService } from './auth-session.service';
import { SessionService } from './session.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import type { LoggerService } from '../services/logger.service';

describe('Session login flow', () => {
	let authSessionService: AuthSessionService;
	let sessionService: SessionService;
	let notificationToastService: Pick<NotificationToastService, 'addToast'>;
	// let routerMock: Pick<Router, 'navigateByUrl'>;

	beforeEach(() => {
		notificationToastService = { addToast: jest.fn() };
		// routerMock = { navigateByUrl: jest.fn() };

		localStorage.clear();
		window.location.hash = '';

		authSessionService = new AuthSessionService(
			notificationToastService as NotificationToastService,
		);

		const loggerMock: Pick<LoggerService, 'warn'> = {
			warn: jest.fn(),
		};

		sessionService = new SessionService(loggerMock as LoggerService);
	});

	it('should create session and load it from hash', () => {
		// 1. Входим как пользователь
		authSessionService.loginAsUser('123', 'test@example.com', 'Test User');

		// 2. Проверяем, что в localStorage появилась сессия
		const sid = window.location.hash.match(/sid=([^&]+)/)?.[1];
		expect(sid).toBeTruthy();

		const sessionRaw = localStorage.getItem(`session_${sid}`);
		expect(sessionRaw).toBeTruthy();

		if (!sessionRaw) {
			throw new Error('Session not found in localStorage');
		}
		const sessionObj = JSON.parse(sessionRaw);
		expect(sessionObj.user.id).toBe('123');
		expect(sessionObj.user.email).toBe('test@example.com');

		// 3. Загружаем сессию через SessionService
		sessionService.loadSessionFromHash();
		const session = sessionService.getSession();
		expect(session?.user.id).toBe('123');
		expect(session?.user.email).toBe('test@example.com');
	});
});
