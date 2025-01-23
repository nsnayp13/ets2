import {createParamDecorator, ExecutionContext} from '@nestjs/common';

export const JwtToken = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const authorizationHeader = request.headers.authorization;
    if (!authorizationHeader) {
      return null;
    }
    return authorizationHeader.split(' ')[1]; // Извлекаем токен
  },
);
