import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// export const AuthGuardFabric = (required: boolean = false) => {
//   @Injectable()
//   class JwtAuthGuard extends AuthGuard('required-jwt') {
//     canActivate(context: ExecutionContext) {
//       return super.canActivate(context);
//     }
//
//     handleRequest(err, user, info) {
//       if (err || (required && !user)) {
//         throw err || new UnauthorizedException();
//       }
//       return user ?? null;
//     }
//   }
//
//   return JwtAuthGuard;
// };

@Injectable()
export class JwtAuthGuard extends AuthGuard('required-jwt') {
	canActivate(context: ExecutionContext) {
		return super.canActivate(context);
	}

	// eslint-disable-next-line unused-imports/no-unused-vars
	handleRequest(err, user, info) {
		if (err || !user) {
			throw err || new UnauthorizedException();
		}
		return user;
	}
}
