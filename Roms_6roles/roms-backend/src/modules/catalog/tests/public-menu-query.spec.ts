import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { expect, it } from 'vitest';
import { PublicMenuQueryDto } from '../catalog.controller.js';
import { CatalogQueryDto } from '../dto/catalog.dto.js';

const pipe = new ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } });
const read = (page: string, pageSize: string) => pipe.transform({page, pageSize}, {type:'query', metatype:PublicMenuQueryDto});

it('parses valid public pagination with the production pipe and preserves staff defaults', async () => {
  expect(await read('2','100')).toMatchObject({page:2,pageSize:100});
  expect(new CatalogQueryDto()).toMatchObject({page:1,pageSize:20});
});
it.each([['0','20'],['1.5','10'],['1','101'],['2e1','5']])('rejects page %s or size %s',async (page,size)=>{
  await expect(read(page,size)).rejects.toBeInstanceOf(BadRequestException);
});
