import {ExtractJwt, Strategy} from 'passport-jwt';
import {PassportStrategy} from '@nestjs/passport';
import {Injectable} from '@nestjs/common';
import {jwtConstants} from "./constants";
import {JwtPayloadType} from "./jwt.type";


@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'required-jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtConstants.secret,
    });
  }

  async validate(payload: JwtPayloadType) {
    return {
      id: payload.id,
      email: payload.email,
    };
  }
}
