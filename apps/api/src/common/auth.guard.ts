import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import jwt from 'jsonwebtoken';
import { ROLES_KEY } from './auth.decorator.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const token = request.cookies?.acme_session;
    if (!token) throw new UnauthorizedException('Authentication required');

    try {
      const secret = process.env.JWT_SECRET;
      if (!secret && process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET must be configured in production');
      }
      request.user = jwt.verify(token, secret ?? 'development-only-secret');
    } catch {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && !requiredRoles.includes(request.user.role)) {
      throw new ForbiddenException('Insufficient role permissions');
    }
    return true;
  }
}
