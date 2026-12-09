// FR-01, FR-02, FR-32 | AT-01–AT-05, AT-32, AT-38
// UML: StudentAccount, MerchantAccount, AdministratorAccount, Merchant;
// UC_Register, UC_Login, UC_Merchants, UC_Admins, sequence-admin and sequence-catalog.
import {
  BadRequestException, Body, ConflictException, Controller, ForbiddenException, Get,
  Injectable, Param, Patch, Post, Req, Res, UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from './database';

interface Credentials { account: string; password: string }
interface StudentSignIn { studentNumber: string; password: string }
interface StudentRegistration extends StudentSignIn { nickname: string }
interface MerchantBasicInformation {
  name: string;
  account: string;
  initialPassword: string;
  password?: string;
  description?: string;
}
export interface Session {
  role: 'student' | 'merchant' | 'administrator';
  accountId: string;
  merchantId?: string;
}
export interface SessionRequest { headers: { cookie?: string } }
interface CookieResponse {
  cookie(name: string, value: string, options: { httpOnly: boolean; sameSite: 'lax'; path: string }): void;
}
interface SessionResponse { json(session: Session | null): void }

export function requiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException(`${label}為必填`);
  }
  return value;
}

function passwordCredential(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function verifyPassword(password: string, credential: string): boolean {
  const [salt, hash] = credential.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function accountConflict(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new ConflictException('學號、商家名稱或登入帳號已存在');
  }
  throw error;
}

@Injectable()
export class AccountsService {
  private readonly sessions = new Map<string, Session>();
  constructor(private readonly prisma: PrismaService) {}

  async registerStudent(registration: StudentRegistration) {
    const studentNumber = requiredText(registration.studentNumber, '學號');
    const nickname = requiredText(registration.nickname, '暱稱');
    const password = requiredText(registration.password, '密碼');
    try {
      const student = await this.prisma.studentAccount.create({
        data: { studentNumber, nickname, passwordCredential: passwordCredential(password) },
      });
      return { studentAccountId: student.id };
    } catch (error) { accountConflict(error); }
  }

  async signInStudent(credentials: StudentSignIn): Promise<Session> {
    const student = await this.prisma.studentAccount.findUnique({
      where: { studentNumber: requiredText(credentials.studentNumber, '學號') },
    });
    if (!student || !verifyPassword(requiredText(credentials.password, '密碼'), student.passwordCredential)) {
      throw new UnauthorizedException('登入資料不正確');
    }
    return { role: 'student', accountId: student.id };
  }

  async signInMerchant(credentials: Credentials): Promise<Session> {
    const merchant = await this.prisma.merchantAccount.findUnique({
      where: { account: requiredText(credentials.account, '帳號') },
    });
    if (!merchant || !verifyPassword(requiredText(credentials.password, '密碼'), merchant.passwordCredential)) {
      throw new UnauthorizedException('登入資料不正確');
    }
    return { role: 'merchant', accountId: merchant.id, merchantId: merchant.merchantId };
  }

  async signInAdministrator(credentials: Credentials): Promise<Session> {
    const administrator = await this.prisma.administratorAccount.findUnique({
      where: { account: requiredText(credentials.account, '帳號') },
    });
    if (!administrator || !verifyPassword(requiredText(credentials.password, '密碼'), administrator.passwordCredential)) {
      throw new UnauthorizedException('登入資料不正確');
    }
    return { role: 'administrator', accountId: administrator.id };
  }

  startSession(session: Session, response: CookieResponse): Session {
    const token = randomBytes(32).toString('hex');
    this.sessions.set(token, session);
    response.cookie('campus_session', token, { httpOnly: true, sameSite: 'lax', path: '/' });
    return session;
  }

  currentSession(request: SessionRequest): Session | null {
    const cookie = request.headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith('campus_session='));
    return this.sessions.get(cookie?.slice('campus_session='.length) ?? '') ?? null;
  }

  requireRole(request: SessionRequest, role: Session['role']): Session {
    const session = this.currentSession(request);
    if (!session) throw new UnauthorizedException('請先登入');
    if (session.role !== role) throw new ForbiddenException('此角色無法使用此功能');
    return session;
  }
}

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get('session')
  currentSession(@Req() request: SessionRequest, @Res() response: SessionResponse) {
    response.json(this.accounts.currentSession(request));
  }

  @Post('students')
  registerStudent(@Body() registration: StudentRegistration) { return this.accounts.registerStudent(registration); }

  @Post('students/sign-in')
  async signInStudent(@Body() credentials: StudentSignIn, @Res({ passthrough: true }) response: CookieResponse) {
    return this.accounts.startSession(await this.accounts.signInStudent(credentials), response);
  }

  @Post('merchants/sign-in')
  async signInMerchant(@Body() credentials: Credentials, @Res({ passthrough: true }) response: CookieResponse) {
    return this.accounts.startSession(await this.accounts.signInMerchant(credentials), response);
  }

  @Post('administrators/sign-in')
  async signInAdministrator(@Body() credentials: Credentials, @Res({ passthrough: true }) response: CookieResponse) {
    return this.accounts.startSession(await this.accounts.signInAdministrator(credentials), response);
  }
}

@Injectable()
export class AdministrationService {
  constructor(private readonly prisma: PrismaService) {}

  listMerchants() {
    return this.prisma.merchant.findMany({
      select: { id: true, name: true, description: true, active: true, accounts: { select: { account: true } } },
    });
  }

  private validateMerchant(information: Partial<MerchantBasicInformation>, creating: boolean) {
    const data: { name?: string; description?: string } = {};
    if (creating || information.name !== undefined) data.name = requiredText(information.name, '商家名稱');
    if (information.description !== undefined) {
      if (typeof information.description !== 'string' || Array.from(information.description).length > 200) {
        throw new BadRequestException('簡介最多 200 字');
      }
      data.description = information.description;
    }
    return data;
  }

  async createMerchant(information: MerchantBasicInformation) {
    const data = this.validateMerchant(information, true);
    const account = requiredText(information.account, '登入帳號');
    const password = requiredText(information.initialPassword, '初始密碼');
    try {
      const merchant = await this.prisma.merchant.create({
        data: {
          name: data.name!, description: data.description ?? '', active: true,
          accounts: { create: { account, passwordCredential: passwordCredential(password) } },
        },
      });
      return { merchantId: merchant.id, accountCredentials: { account, password } };
    } catch (error) { accountConflict(error); }
  }

  async updateMerchant(merchantId: string, information: Partial<MerchantBasicInformation>) {
    const data = this.validateMerchant(information, false);
    const accountData: { account?: string; passwordCredential?: string } = {};
    if (information.account !== undefined) accountData.account = requiredText(information.account, '登入帳號');
    if (information.password !== undefined) accountData.passwordCredential = passwordCredential(requiredText(information.password, '密碼'));
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const merchant = await transaction.merchant.update({ where: { id: merchantId }, data });
        if (Object.keys(accountData).length) {
          await transaction.merchantAccount.updateMany({ where: { merchantId }, data: accountData });
        }
        return { merchantId: merchant.id, name: merchant.name, description: merchant.description, active: merchant.active };
      });
    } catch (error) { accountConflict(error); }
  }

  async deactivateMerchant(merchantId: string) {
    const merchant = await this.prisma.merchant.update({ where: { id: merchantId }, data: { active: false } });
    return { merchantId: merchant.id, name: merchant.name, active: merchant.active };
  }

  async createAdministrator(details: Credentials) {
    const account = requiredText(details.account, '登入帳號');
    const password = requiredText(details.password, '密碼');
    try {
      const administrator = await this.prisma.administratorAccount.create({
        data: { account, passwordCredential: passwordCredential(password) },
      });
      return { administratorAccountId: administrator.id };
    } catch (error) { accountConflict(error); }
  }
}

@Controller('administration')
export class AdministrationController {
  constructor(private readonly administration: AdministrationService, private readonly accounts: AccountsService) {}

  @Get('merchants')
  listMerchants(@Req() request: SessionRequest) {
    this.accounts.requireRole(request, 'administrator');
    return this.administration.listMerchants();
  }

  @Post('merchants')
  createMerchant(@Req() request: SessionRequest, @Body() information: MerchantBasicInformation) {
    this.accounts.requireRole(request, 'administrator');
    return this.administration.createMerchant(information);
  }

  @Patch('merchants/:merchantId')
  updateMerchant(@Req() request: SessionRequest, @Param('merchantId') merchantId: string, @Body() information: Partial<MerchantBasicInformation>) {
    this.accounts.requireRole(request, 'administrator');
    return this.administration.updateMerchant(merchantId, information);
  }

  @Patch('merchants/:merchantId/deactivate')
  deactivateMerchant(@Req() request: SessionRequest, @Param('merchantId') merchantId: string) {
    this.accounts.requireRole(request, 'administrator');
    return this.administration.deactivateMerchant(merchantId);
  }

  @Post('administrators')
  createAdministrator(@Req() request: SessionRequest, @Body() details: Credentials) {
    this.accounts.requireRole(request, 'administrator');
    return this.administration.createAdministrator(details);
  }
}
