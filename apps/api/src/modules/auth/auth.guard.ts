import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { AuthService, type JwtSessionPayload } from "./auth.service.js";

export interface AuthenticatedRequest extends FastifyRequest {
  user?: JwtSessionPayload;
  cookies: Record<string, string | undefined>;
}

export const SESSION_COOKIE_NAME = "mnst_session";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      throw new UnauthorizedException("請先登入 Discord 帳號");
    }

    const payload = this.authService.verifyToken(token);
    if (!payload) {
      throw new UnauthorizedException("登入已過期或無效，請重新登入");
    }

    req.user = payload;
    return true;
  }
}
