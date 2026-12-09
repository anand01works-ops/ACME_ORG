import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController route', () => {
  let app: INestApplication<App>;
  const login = vi.fn().mockResolvedValue({
    token: 'test-token',
    user: { sub: 'user-1', email: 'admin@acme.local', role: 'SUPER_ADMIN' },
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: { login } }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves login at /api/auth/login with a session cookie', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@acme.local', password: 'Admin@123' })
      .expect(201)
      .expect('set-cookie', /acme_session=test-token/);
    expect(login).toHaveBeenCalledWith('admin@acme.local', 'Admin@123');
  });
});
