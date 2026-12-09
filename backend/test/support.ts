// FR-01–FR-33 | AT-01–AT-50 | UML: account, catalog and order stores used as isolated preconditions.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppModule } from '../src/app.module';

export function testPassword(name: string): string {
  const value = process.env[name];
  if (!value || value === '<set-in-environment>') throw new Error(`Set ${name} in the environment.`);
  return value;
}

export function accepted(response: { status: number; body: unknown }): void {
  expect(response.status).toBeGreaterThanOrEqual(200);
  expect(response.status).toBeLessThan(300);
}

export function refused(response: { status: number; body: { outcome?: string; reason?: string; message?: unknown } }): void {
  const rejected = response.status >= 400 || response.body.outcome === 'failed';
  expect(rejected).toBe(true);
  expect(response.body.reason ?? response.body.message).toBeTruthy();
}

export type Agent = ReturnType<typeof request.agent>;
export type StockMode = 'QUANTITY' | 'MANUAL_SOLD_OUT';
export interface ItemInput {
  name: string;
  basePrice: number;
  inventoryMode: StockMode;
  stockQuantity?: number;
  manuallySoldOut?: boolean;
  categoryId?: string | null;
  optionGroups: { minimumSelections: number; maximumSelections: number; options: { name: string; surcharge: number }[] }[];
}
export const itemInput = (overrides: Partial<ItemInput> = {}): ItemInput => ({
  name: '測試餐', basePrice: 50, inventoryMode: 'QUANTITY', stockQuantity: 20, optionGroups: [], ...overrides,
});

export class AcceptanceSystem {
  app!: NestExpressApplication;
  db!: PrismaClient;
  admin!: Agent;
  private directory!: string;
  private previousUrl = process.env.DATABASE_URL;

  async start(): Promise<void> {
    testPassword('TEST_STUDENT_PASSWORD');
    testPassword('TEST_MERCHANT_PASSWORD');
    const adminPassword = testPassword('TEST_ADMIN_PASSWORD');
    this.directory = mkdtempSync(resolve(__dirname, '.fixture-'));
    process.env.DATABASE_URL = `file:${resolve(this.directory, 'acceptance.db')}`;
    const schema = readFileSync(resolve(__dirname, '../prisma/schema.prisma'), 'utf8')
      .replace(/url\s*=\s*"file:[^"]+"/, 'url = env("DATABASE_URL")');
    const schemaPath = resolve(this.directory, 'schema.prisma');
    writeFileSync(schemaPath, schema);
    execFileSync(process.execPath, [resolve(__dirname, '../node_modules/prisma/build/index.js'), 'db', 'push', '--schema', schemaPath, '--skip-generate'], { stdio: 'inherit', env: process.env });
    execFileSync(process.execPath, [resolve(__dirname, '../prisma/seed.js')], {
      stdio: 'inherit', env: { ...process.env, SEED_ADMIN_ACCOUNT: 'acceptance-admin', SEED_ADMIN_PASSWORD: adminPassword },
    });
    this.db = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
    this.app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
    this.app.useBodyParser('json', { limit: '8mb' });
    this.app.setGlobalPrefix('api');
    await this.app.init();
  }

  async reset(): Promise<void> {
    await this.db.selectedOption.deleteMany();
    await this.db.orderLine.deleteMany();
    await this.db.suborder.deleteMany();
    await this.db.order.deleteMany();
    await this.db.customOption.deleteMany();
    await this.db.optionGroup.deleteMany();
    await this.db.item.deleteMany();
    await this.db.category.deleteMany();
    await this.db.merchantAccount.deleteMany();
    await this.db.merchant.deleteMany();
    await this.db.studentAccount.deleteMany();
    await this.db.administratorAccount.deleteMany({ where: { account: { not: 'acceptance-admin' } } });
    this.admin = this.agent();
    accepted(await this.admin.post('/api/accounts/administrators/sign-in').send({
      account: 'acceptance-admin', password: testPassword('TEST_ADMIN_PASSWORD'),
    }));
  }

  agent(): Agent { return request.agent(this.app.getHttpServer()); }

  async student(studentNumber = 'STU001'): Promise<{ agent: Agent; id: string }> {
    const agent = this.agent();
    const registration = await agent.post('/api/accounts/students').send({
      studentNumber, nickname: '測試學生', password: testPassword('TEST_STUDENT_PASSWORD'),
    });
    accepted(registration);
    accepted(await agent.post('/api/accounts/students/sign-in').send({ studentNumber, password: testPassword('TEST_STUDENT_PASSWORD') }));
    return { agent, id: (await this.db.studentAccount.findUniqueOrThrow({ where: { studentNumber } })).id };
  }

  async merchant(name = 'A 測試店', account = 'merchant-a'): Promise<{ agent: Agent; id: string }> {
    const result = await this.admin.post('/api/administration/merchants').send({
      name, account, initialPassword: testPassword('TEST_MERCHANT_PASSWORD'), description: '',
    });
    accepted(result);
    const agent = this.agent();
    accepted(await agent.post('/api/accounts/merchants/sign-in').send({ account, password: testPassword('TEST_MERCHANT_PASSWORD') }));
    return { agent, id: result.body.merchantId };
  }

  async item(merchant: Agent, details = itemInput()): Promise<string> {
    const result = await merchant.post('/api/merchant/catalog/items').send(details);
    accepted(result);
    expect(typeof result.body.itemId).toBe('string');
    return result.body.itemId;
  }

  async stop(): Promise<void> {
    await this.app?.close();
    await this.db?.$disconnect();
    if (this.directory) rmSync(this.directory, { recursive: true, force: true });
    if (this.previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = this.previousUrl;
  }
}
