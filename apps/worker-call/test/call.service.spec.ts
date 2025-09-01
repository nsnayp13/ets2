import { Test, TestingModule } from '@nestjs/testing';
import { CallService, CallEntity, CallProviderEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

// моки для репозиториев
const mockRepo = () => ({
	findOne: jest.fn(),
	findOneOrFail: jest.fn(),
});

describe('CallService', () => {
	let service: CallService;

	const emMock = {
		persistAndFlush: jest.fn(),
		findOne: jest.fn(),
	};

	const callRepo = mockRepo();
	const callStatusRepo = mockRepo();
	const callProviderRepo = mockRepo();
	const userExtRepo = mockRepo();
	const clientRepo = mockRepo();
	const accountRepo = mockRepo();

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CallService,
				{ provide: EntityManager, useValue: emMock },
				{ provide: 'CallEntityRepository', useValue: callRepo },
				{ provide: 'CallStatusEntityRepository', useValue: callStatusRepo },
				{ provide: 'CallProviderEntityRepository', useValue: callProviderRepo },
				{ provide: 'UserExtEntityRepository', useValue: userExtRepo },
				{ provide: 'ClientEntityRepository', useValue: clientRepo },
				{ provide: 'AccountEntityRepository', useValue: accountRepo },
			],
		})
			// @InjectRepository в сервисе привязывается по токенам вида <Entity>.Repository
			.overrideProvider('CallEntityRepository')
			.useValue(callRepo)
			.overrideProvider('CallStatusEntityRepository')
			.useValue(callStatusRepo)
			.overrideProvider('CallProviderEntityRepository')
			.useValue(callProviderRepo)
			.overrideProvider('UserExtEntityRepository')
			.useValue(userExtRepo)
			.overrideProvider('ClientEntityRepository')
			.useValue(clientRepo)
			.overrideProvider('AccountEntityRepository')
			.useValue(accountRepo)
			.compile();

		service = module.get<CallService>(CallService);

		jest.clearAllMocks();
	});

	it('should process incoming answered call', async () => {
		const payload = {
			recordingfile: 'in-123-456-20250829-abcdef.wav',
			dstchannel: 'SIP/101-00000001',
			src: '79998887766',
			cnum: '101',
			dst: '89995554433',
			disposition: 'ANSWERED',
			calldate: '2025-08-29 12:00:00',
			duration: '45',
			uniqueid: '1693297200.1',
		};

		callProviderRepo.findOneOrFail.mockResolvedValue(new CallProviderEntity());
		callStatusRepo.findOneOrFail.mockResolvedValue({ id: 1, status: 'ANSWERED' });
		userExtRepo.findOne.mockResolvedValue(null);
		emMock.findOne.mockResolvedValue(null); // findClientByPhone -> ContactPhoneEntity

		const call = await service.processAsteriskCall(payload);

		expect(call).toBeInstanceOf(CallEntity);
		expect(call.phoneNumber).toBe('79998887766');
		expect(call.incoming).toBe(true);
		expect(call.status).toBe(1);
		expect(emMock.persistAndFlush).toHaveBeenCalled();
	});

	it('should return existing call if uniqueid already exists', async () => {
		const payload = {
			recordingfile: 'out-101-89995554433-20250829-abcdef.wav',
			dstchannel: '',
			src: '101',
			cnum: '101',
			dst: '89995554433',
			disposition: 'NO ANSWER',
			calldate: '2025-08-29 13:00:00',
			duration: '0',
			uniqueid: '1693297200.2',
		};

		const existCall = new CallEntity();
		callRepo.findOne.mockResolvedValue(existCall);

		const call = await service.processAsteriskCall(payload);
		expect(call).toBe(existCall);
		expect(emMock.persistAndFlush).not.toHaveBeenCalled();
	});

	it('should process outgoing answered call', async () => {
		const payload = {
			recordingfile: 'out-101-89995554433-20250829-abcdef.wav',
			dstchannel: '', // у исходящих не критично
			src: '101',
			cnum: '101', // оператор, кто звонил
			dst: '9995554433', // кому звоним
			disposition: 'ANSWERED',
			calldate: '2025-08-29 14:00:00',
			duration: '60',
			uniqueid: '1693297200.3',
		};

		callProviderRepo.findOneOrFail.mockResolvedValue(new CallProviderEntity());
		callStatusRepo.findOneOrFail.mockResolvedValue({ id: 1, status: 'ANSWERED' });
		userExtRepo.findOne.mockResolvedValue({ user: { id: 42 } });
		clientRepo.findOne.mockResolvedValue(null);
		accountRepo.findOne.mockResolvedValue(null);
		callRepo.findOne.mockResolvedValue(null);

		const call = await service.processAsteriskCall(payload);

		expect(call.incoming).toBe(false);
		expect(call.ext).toBe('101');
		expect(call.phoneNumber).toBe('79995554433'); // formatPhoneNumber переведёт 8... в 7...
		expect(call.status).toBe(1);
		expect(call.duration).toBe(60);
		expect(emMock.persistAndFlush).toHaveBeenCalledWith(call);
	});
});
