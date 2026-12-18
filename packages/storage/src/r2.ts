import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

export interface R2StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  keyPrefix?: string;
  cdnBaseUrl: string;
}

export interface OptimizeImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export interface UploadResult {
  key: string;
  cdnUrl: string;
  bytes: number;
}

export class R2Storage {
  private readonly client: S3Client;
  private readonly bucketName: string;
  private readonly keyPrefix: string;
  private readonly cdnBaseUrl: string;

  constructor(config: R2StorageConfig) {
    this.bucketName = config.bucketName;
    this.keyPrefix = (config.keyPrefix ?? "mnst").replace(/^\/+|\/+$/g, "");
    this.cdnBaseUrl = config.cdnBaseUrl.replace(/\/+$/g, "");

    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  buildKey(relativePath: string): string {
    const clean = relativePath.replace(/^\/+/, "");
    return this.keyPrefix ? `${this.keyPrefix}/${clean}` : clean;
  }

  buildCdnUrl(key: string): string {
    return `${this.cdnBaseUrl}/${key.replace(/^\/+/, "")}`;
  }

  monsterImageKey(number: number): string {
    return this.buildKey(`monsters/${number}.webp`);
  }

  monsterArtworkKey(number: number): string {
    return this.buildKey(`artworks/${number}.webp`);
  }

  questImageKey(questId: number): string {
    return this.buildKey(`quests/${questId}.webp`);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );
      return true;
    } catch {
      return false;
    }
  }

  async convertToWebp(input: Buffer, options: OptimizeImageOptions = {}): Promise<Buffer> {
    const { maxWidth = 256, maxHeight = 256, quality = 82 } = options;
    return sharp(input)
      .resize(maxWidth, maxHeight, { fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer();
  }

  async uploadWebp(key: string, webpBuffer: Buffer): Promise<UploadResult> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: webpBuffer,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    return {
      key,
      cdnUrl: this.buildCdnUrl(key),
      bytes: webpBuffer.byteLength,
    };
  }

  async uploadImageAsWebp(
    key: string,
    rawBuffer: Buffer,
    options?: OptimizeImageOptions,
  ): Promise<UploadResult> {
    const webpBuffer = await this.convertToWebp(rawBuffer, options);
    return this.uploadWebp(key, webpBuffer);
  }
}

export function isR2Configured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET_NAME &&
      env.CDN_BASE_URL,
  );
}

export function createR2StorageFromEnv(env: NodeJS.ProcessEnv = process.env): R2Storage {
  const accountId = env.R2_ACCOUNT_ID;
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  const bucketName = env.R2_BUCKET_NAME;
  const cdnBaseUrl = env.CDN_BASE_URL;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !cdnBaseUrl) {
    throw new Error(
      "缺少 Cloudflare R2 設定：請確認 R2_ACCOUNT_ID、R2_ACCESS_KEY_ID、R2_SECRET_ACCESS_KEY、R2_BUCKET_NAME、CDN_BASE_URL",
    );
  }

  return new R2Storage({
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    keyPrefix: env.R2_KEY_PREFIX ?? "mnst",
    cdnBaseUrl,
  });
}
