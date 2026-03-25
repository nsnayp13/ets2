import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';

/**
 * Портирование PHP KeyEncodeService::strcode — XOR-шифр с SHA1-гаммой.
 * Используется для кодирования/декодирования ключей offerKey, basketItemKey, key.
 */
@Injectable()
export class KeyEncodeService {
	private readonly salt = 'Dn1*#2n!7j';

	/**
	 * XOR-шифрование (симметрично: encode = decode).
	 * Воспроизводит PHP-логику: gamma строится SHA1-итерациями, XOR byte-by-byte.
	 */
	private strcode(input: Buffer, passw: string): Buffer {
		const len = input.length;
		const n = len > 100 ? 8 : 2;
		const passwBuf = Buffer.from(passw, 'binary');
		const saltBuf = Buffer.from(this.salt, 'binary');

		const gamma = Buffer.alloc(len);
		let filled = 0;

		while (filled < len) {
			const toHash = Buffer.concat([passwBuf, gamma.slice(0, filled), saltBuf]);
			const hash = createHash('sha1').update(toHash).digest();
			const take = Math.min(n, len - filled);
			hash.copy(gamma, filled, 0, take);
			filled += take;
		}

		const result = Buffer.alloc(len);
		for (let i = 0; i < len; i++) {
			result[i] = input[i] ^ gamma[i];
		}
		return result;
	}

	encode(data: object, passw: string): string {
		const json = JSON.stringify(data);
		const encoded = this.strcode(Buffer.from(json, 'binary'), passw);
		return encoded.toString('base64');
	}

	decode<T>(key: string, passw: string): T {
		const buf = Buffer.from(key, 'base64');
		const decoded = this.strcode(buf, passw);
		return JSON.parse(decoded.toString('binary')) as T;
	}
}
