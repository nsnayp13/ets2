import {
  Injectable,
} from '@nestjs/common';

import {JwtService as JwtServiceNest} from '@nestjs/jwt';
import {EntityManager} from '@mikro-orm/postgresql';
import {AccountEntity} from "../entity/account.entity";
import {JwtRefreshTokenEntity} from "./jwt-refresh-token.entity";

@Injectable()
export class JwtService {
  constructor(
    private readonly em: EntityManager,
    private jwtServiceNest: JwtServiceNest
  ) {
  }

  async pairCreate(account: AccountEntity) {
    const payload = {id: account.id, email: account.email}
    const refreshToken = await this.jwtRefreshCreate(account);
    const accessToken = this.jwtAccessCreate(payload);
    return {refreshToken, accessToken}
  }

  async jwtRefreshCreate(account: AccountEntity) {
    const refreshToken = new JwtRefreshTokenEntity();
    refreshToken.account = account;
    refreshToken.token = this.jwtServiceNest.sign({id: account.id, email: account.email}, {expiresIn: '1h'});
    await this.em.persistAndFlush(refreshToken);
    return refreshToken.token;
  }

  jwtAccessCreate(payload: { id: number, email: string }) {
    return this.jwtServiceNest.sign({...payload}, {expiresIn: '10m'});
  }

  async find(token: string) {
    return this.em.getRepository(JwtRefreshTokenEntity).findOne({token})
  }

}
