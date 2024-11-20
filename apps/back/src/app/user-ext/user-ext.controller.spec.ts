import { Test, TestingModule } from '@nestjs/testing';
import { UserExtController } from './user-ext.controller';

describe('UserExtController', () => {
  let controller: UserExtController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserExtController],
    }).compile();

    controller = module.get<UserExtController>(UserExtController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
