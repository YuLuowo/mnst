import { type Database, accounts, eq, sql, users } from "@mnst/db";
import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import * as jwt from "jsonwebtoken";
import { DRIZZLE_DB } from "../../database/database.module.js";

export interface JwtSessionPayload {
  sub: string;
  discordId: string | null;
  username: string | null;
}

export interface PublicUser {
  id: string;
  discordId: string | null;
  username: string | null;
  name: string | null;
  image: string | null;
}

interface DiscordTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type: string;
}

interface DiscordUserResponse {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
  banner?: string | null;
  email?: string | null;
}

@Injectable()
export class AuthService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 16) {
      throw new ServiceUnavailableException("伺服器尚未設定 JWT_SECRET");
    }
    return secret;
  }

  getDiscordConfig() {
    const clientId = process.env.DISCORD_CLIENT_ID;
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;
    const redirectUri =
      process.env.DISCORD_REDIRECT_URI ||
      "https://api.mnst.yuluowo.com/api/v1/auth/discord/callback";
    if (!clientId || !clientSecret) {
      throw new ServiceUnavailableException(
        "伺服器尚未設定 DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET",
      );
    }
    return { clientId, clientSecret, redirectUri };
  }

  getDiscordAuthorizeUrl(state: string): string {
    const { clientId, redirectUri } = this.getDiscordConfig();
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify",
      state,
    });
    return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
  }

  async exchangeDiscordCode(code: string): Promise<{ token: string; user: PublicUser }> {
    const { clientId, clientSecret, redirectUri } = this.getDiscordConfig();

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException("Discord 授權碼驗證失敗");
    }

    const tokenData = (await tokenRes.json()) as DiscordTokenResponse;

    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      throw new UnauthorizedException("無法取得 Discord 使用者資料");
    }

    const discordUser = (await userRes.json()) as DiscordUserResponse;
    const avatarUrl = discordUser.avatar
      ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png?size=128`
      : null;
    const displayName = discordUser.global_name || discordUser.username;
    const now = new Date();

    const [upsertedUser] = await this.db
      .insert(users)
      .values({
        discordId: discordUser.id,
        username: discordUser.username,
        name: displayName,
        image: avatarUrl,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.discordId,
        set: {
          username: sql`excluded.username`,
          name: sql`excluded.name`,
          image: sql`excluded.image`,
          updatedAt: now,
        },
      })
      .returning();

    if (!upsertedUser) {
      throw new UnauthorizedException("建立使用者失敗");
    }

    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000)
      : null;

    await this.db
      .insert(accounts)
      .values({
        userId: upsertedUser.id,
        provider: "discord",
        providerAccountId: discordUser.id,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token ?? null,
        expiresAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [accounts.provider, accounts.providerAccountId],
        set: {
          accessToken: sql`excluded.access_token`,
          refreshToken: sql`excluded.refresh_token`,
          expiresAt: sql`excluded.expires_at`,
          updatedAt: now,
        },
      });

    const payload: JwtSessionPayload = {
      sub: upsertedUser.id,
      discordId: upsertedUser.discordId,
      username: upsertedUser.username,
    };

    const token = jwt.sign(payload, this.getJwtSecret(), { expiresIn: "30d" });

    return {
      token,
      user: {
        id: upsertedUser.id,
        discordId: upsertedUser.discordId,
        username: upsertedUser.username,
        name: upsertedUser.name,
        image: upsertedUser.image,
      },
    };
  }

  verifyToken(token: string): JwtSessionPayload | null {
    try {
      const secret = process.env.JWT_SECRET;
      if (!secret) return null;
      return jwt.verify(token, secret) as JwtSessionPayload;
    } catch {
      return null;
    }
  }

  async getPublicUser(userId: string): Promise<PublicUser | null> {
    const [row] = await this.db
      .select({
        id: users.id,
        discordId: users.discordId,
        username: users.username,
        name: users.name,
        image: users.image,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return row ?? null;
  }
}
