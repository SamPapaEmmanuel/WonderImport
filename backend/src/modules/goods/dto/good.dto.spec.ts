import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateGoodDto, UpdateGoodDto } from './good.dto';

const input = {
  itemName: 'Mini Fan', quantity: 2, unitCost: '4',
  clientId: '11111111-1111-4111-8111-111111111111',
  categoryId: '22222222-2222-4222-8222-222222222222',
};

describe('optional supplier validation', () => {
  it.each([undefined, null, '33333333-3333-4333-8333-333333333333'])('accepts supplierId=%s', async (supplierId) => {
    expect(await validate(plainToInstance(CreateGoodDto, { ...input, supplierId }))).toEqual([]);
    expect(await validate(plainToInstance(UpdateGoodDto, { supplierId }))).toEqual([]);
  });

  it.each(['', 'invalid-id'])('rejects malformed supplierId=%s', async (supplierId) => {
    for (const dto of [plainToInstance(CreateGoodDto, { ...input, supplierId }), plainToInstance(UpdateGoodDto, { supplierId })]) {
      expect((await validate(dto)).map((error) => error.property)).toContain('supplierId');
    }
  });
});
