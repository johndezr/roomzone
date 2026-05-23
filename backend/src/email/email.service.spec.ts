import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { EmailService } from './email.service';

function makeService(transport: string) {
  const configMap: Record<string, string> = { EMAIL_TRANSPORT: transport };
  return Test.createTestingModule({
    providers: [
      EmailService,
      {
        provide: ConfigService,
        useValue: { get: (key: string) => configMap[key] },
      },
    ],
  })
    .compile()
    .then((m) => m.get(EmailService));
}

describe('EmailService — console transport', () => {
  let service: EmailService;
  let logSpy: jest.SpyInstance;

  beforeEach(async () => {
    service = await makeService('console');
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('logea el email de credenciales iniciales con subject correcto', async () => {
    await service.sendCredentials({
      to: 'nuevo@test.com',
      firstName: 'Ana',
      password: 'Ab3!xyz789Kq',
      subject: 'Bienvenido a Roomzone',
    });

    expect(logSpy).toHaveBeenCalledTimes(1);
    const logged: string = logSpy.mock.calls[0][0];
    expect(logged).toContain('nuevo@test.com');
    expect(logged).toContain('Bienvenido a Roomzone');
    expect(logged).toContain('Ab3!xyz789Kq');
  });

  it('logea el email de reseteo de contraseña con subject correcto', async () => {
    await service.sendCredentials({
      to: 'otro@test.com',
      firstName: 'Luis',
      password: 'Rq7*mnpAsd4Z',
      subject: 'Tu contraseña ha sido reseteada',
    });

    const logged: string = logSpy.mock.calls[0][0];
    expect(logged).toContain('Tu contraseña ha sido reseteada');
    expect(logged).toContain('Rq7*mnpAsd4Z');
  });
});
