import { randomUUID } from 'node:crypto';
import { Catch, HttpException, HttpStatus, type ArgumentsHost, type INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { problem } from '@rkr/contracts';
import { ZodError } from 'zod';
import helmet from 'helmet';
import { pino } from 'pino';
import type { Request, Response, NextFunction } from 'express';
const log = pino({ enabled: process.env.NODE_ENV !== 'test' });
@Catch()
class Errors {
    catch(error: unknown, host: ArgumentsHost) {
        const res = host.switchToHttp().getResponse<Response>();
        const validation = error instanceof ZodError;
        const statusCode = validation ? 422 : error instanceof HttpException ? error.getStatus() : 500;
        const code = HttpStatus[statusCode] ?? 'REQUEST_FAILED';
        res.status(statusCode).json(
            problem.parse({
                statusCode,
                code,
                message: validation ? 'Check the highlighted fields' : code.replaceAll('_', ' ').toLowerCase(),
                requestId: res.locals.requestId,
                errors: validation ? error.flatten().fieldErrors : undefined,
            }),
        );
    }
}
export function configureHttp(app: INestApplication) {
    app.use(helmet());
    app.use((req: Request, res: Response, next: NextFunction) => {
        const requestId = randomUUID();
        res.locals.requestId = requestId;
        res.setHeader('X-Request-ID', requestId);
        res.once('finish', () => log.info({ requestId, method: req.method, status: res.statusCode }, 'request'));
        next();
    });
    app.useGlobalFilters(new Errors());
    if (process.env.NODE_ENV !== 'production') {
        const doc = SwaggerModule.createDocument(
            app,
            new DocumentBuilder().setTitle('RKR API').setVersion('1').build(),
        );
        SwaggerModule.setup('api/docs', app, doc);
    }
}
