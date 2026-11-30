import { randomBytes } from "node:crypto";
import { Controller, Get, Post, Query, Req, Res } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { FastifyReply } from "fastify";
import { type AuthenticatedRequest, SESSION_COOKIE_NAME } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";

const OAUTH_STATE_COOKIE = "mnst_oauth_state";

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  const domain = process.env.COOKIE_DOMAIN || (isProd ? ".yuluowo.com" : undefined);
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    domain,
  };
}

function getWebOrigin(): string {
  return (process.env.WEB_ORIGIN || "https://mnst.yuluowo.com").replace(/\/+$/, "");
}

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("discord")
  @ApiOperation({ summary: "導向 Discord OAuth2 登入授權頁" })
  discordLogin(@Res() reply: FastifyReply) {
    const state = randomBytes(16).toString("hex");
    reply.setCookie(OAUTH_STATE_COOKIE, state, {
      ...getCookieOptions(),
      maxAge: 60 * 10,
    });
    const url = this.authService.getDiscordAuthorizeUrl(state);
    return reply.redirect(url, 302);
  }

  @Get("discord/callback")
  @ApiOperation({ summary: "Discord OAuth2 回調端點" })
  async discordCallback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Res() reply: FastifyReply,
  ) {
    const webOrigin = getWebOrigin();
    const storedState = req.cookies?.[OAUTH_STATE_COOKIE];
    reply.clearCookie(OAUTH_STATE_COOKIE, getCookieOptions());

    if (!code || !state || !storedState || state !== storedState) {
      return reply.redirect(`${webOrigin}/?auth_error=invalid_state`, 302);
    }

    try {
      const { token } = await this.authService.exchangeDiscordCode(code);
      reply.setCookie(SESSION_COOKIE_NAME, token, {
        ...getCookieOptions(),
        maxAge: 60 * 60 * 24 * 30,
      });
      return reply.redirect(`${webOrigin}/?auth=success`, 302);
    } catch {
      return reply.redirect(`${webOrigin}/?auth_error=oauth_failed`, 302);
    }
  }

  @Get("me")
  @ApiOperation({ summary: "取得目前登入使用者資訊" })
  async me(@Req() req: AuthenticatedRequest) {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) return { user: null };
    const payload = this.authService.verifyToken(token);
    if (!payload) return { user: null };
    const user = await this.authService.getPublicUser(payload.sub);
    return { user };
  }

  @Post("logout")
  @ApiOperation({ summary: "登出並清除 Session Cookie" })
  logout(@Res({ passthrough: true }) reply: FastifyReply) {
    reply.clearCookie(SESSION_COOKIE_NAME, getCookieOptions());
    return { ok: true };
  }
}
