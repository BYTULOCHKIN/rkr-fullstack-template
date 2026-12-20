import {
    type CanActivate,
    type ExecutionContext,
    UnauthorizedException,
    ForbiddenException,
    SetMetadata,
    createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import { requiresFactor } from './two-factor.js';
import type { Identity } from './auth.js';
export const Public = () => SetMetadata('public', true);
export type Member = Identity['$Infer']['Session'];
type Signed = Request & { member: Member };
export const Current = createParamDecorator(
    (_, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Signed>().member,
);
export class Access implements CanActivate {
    private reflector = new Reflector();
    constructor(private auth?: Identity) {}
    async canActivate(ctx: ExecutionContext) {
        if (this.reflector.getAllAndOverride('public', [ctx.getHandler(), ctx.getClass()])) return true;
        const req = ctx.switchToHttp().getRequest<Signed>();
        if (
            !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
            req.headers.origin !== (process.env.APP_URL || 'http://localhost:9777')
        )
            throw new ForbiddenException();
        const data = await this.auth?.api.getSession({ headers: fromNodeHeaders(req.headers) });
        if (!data?.user.emailVerified) throw new UnauthorizedException();
        if (requiresFactor(data.user) && !data.user.twoFactorEnabled) throw new ForbiddenException();
        req.member = data;
        return true;
    }
}
