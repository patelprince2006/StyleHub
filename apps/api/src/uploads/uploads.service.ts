import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_FOLDERS = [
  'avatars',
  'salons/logos',
  'salons/covers',
  'salons/gallery',
  'services',
  'ai-styles',
  'support-evidence',
] as const;
type UploadFolder = (typeof ALLOWED_FOLDERS)[number];
type PrivateFolder = 'ai-styles' | 'support-evidence';

// The reference identifies the backend even if the write setting changes later.
function isDatabaseRef(ref: string) {
  return ref.split('/')[2].startsWith('db-');
}
export function ownsImage(ref: string, folder: PrivateFolder, ownerId: string): boolean {
  return (
    typeof ref === 'string' &&
    ref.startsWith(`${folder}/${ownerId}/`) &&
    /^(ai-styles|support-evidence)\/[a-zA-Z0-9_-]+\/(?:db-)?[a-f0-9-]{36}\.(jpg|png|webp)$/.test(ref)
  );
}

@Injectable()
export class UploadsService {
  private readonly isConfigured: boolean;
  private readonly baseFolder: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly db: PrismaService,
  ) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');
    this.baseFolder = this.configService.get<string>('CLOUDINARY_FOLDER') || 'stylehub';

    this.isConfigured = Boolean(
      cloudName &&
      apiKey &&
      apiSecret &&
      cloudName !== 'your_cloud_name' &&
      apiKey !== 'your_api_key',
    );

    if (this.isConfigured) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }
  }

  async checkEvidence(ref: string | undefined, authorId: string) {
    if (ref === undefined) return;
    if (!ownsImage(ref, 'support-evidence', authorId)) throw new ForbiddenException();
    if (isDatabaseRef(ref)) {
      const record = await this.db.privateImage.findFirst({
        where: { ref, ownerId: authorId },
        select: { ref: true },
      });
      if (!record) throw new ForbiddenException();
    } else if (!this.isConfigured) {
      throw new ForbiddenException();
    }
  }

  async privateDownload(ref: string, folder: PrivateFolder, ownerId: string) {
    if (!ownsImage(ref, folder, ownerId)) throw new ForbiddenException();
    if (isDatabaseRef(ref)) {
      const record = await this.db.privateImage.findFirst({
        where: { ref, ownerId },
        select: { content: true },
      });
      if (!record) throw new ForbiddenException();
      return this.imageDataUrl(ref, record.content);
    }
    if (!this.isConfigured) throw new ServiceUnavailableException('Image storage unavailable');
    const ext = ref.lastIndexOf('.');
    return cloudinary.utils.private_download_url(
      `${this.baseFolder}/${ref.slice(0, ext)}`,
      ref.slice(ext + 1),
      {
        type: 'authenticated',
        resource_type: 'image',
        expires_at: Math.floor(Date.now() / 1000) + 120,
      },
    );
  }

  // Return bytes only in the already authorized, no-store JSON response. No
  // database download endpoint or reusable bearer URL is exposed.
  private imageDataUrl(ref: string, bytes: Uint8Array) {
    const format = ref.endsWith('.jpg') ? 'jpeg' : ref.endsWith('.png') ? 'png' : 'webp';
    return `data:image/${format};base64,${Buffer.from(bytes).toString('base64')}`;
  }

  private async storePrivateImage(ref: string, ownerId: string, content: Buffer) {
    const budget = this.configService.get<number>('PRIVATE_UPLOAD_BUDGET_MB', 100) * 1024 * 1024;
    // Serializable isolation prevents parallel uploads from overrunning the
    // storage budget. PostgreSQL can measure bytea without fetching it here.
    await this.db.$transaction(async (tx) => {
      const [usage] = await tx.$queryRaw<{ bytes: bigint }[]>
        `SELECT COALESCE(SUM(octet_length("content")), 0) AS bytes FROM "PrivateImage"`;
      if (Number(usage.bytes) + content.length > budget) {
        throw new ServiceUnavailableException('Private image storage is full');
      }
      await tx.privateImage.create({
        data: { ref, ownerId, content: new Uint8Array(content) },
        select: { ref: true },
      });
    }, { isolationLevel: 'Serializable' });
    return { publicId: ref, url: this.imageDataUrl(ref, content) };
  }

  async uploadImage(file: Express.Multer.File, folder: string = 'avatars', ownerId?: string) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are supported');
    }

    const data = file.buffer;
    const valid =
      data?.length >= 12 &&
      ((file.mimetype === 'image/jpeg' &&
        data.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ||
        (file.mimetype === 'image/png' &&
          data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
        (file.mimetype === 'image/webp' &&
          data.toString('ascii', 0, 4) === 'RIFF' &&
          data.toString('ascii', 8, 12) === 'WEBP'));
    if (!valid) throw new BadRequestException('Image content does not match its type');

    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Image size must not exceed 5MB');
    }

    if (!ALLOWED_FOLDERS.includes(folder as UploadFolder)) {
      throw new BadRequestException('Unknown upload folder');
    }
    const sensitive = folder === 'ai-styles' || folder === 'support-evidence';
    if (sensitive && (!ownerId || !/^[a-zA-Z0-9_-]+$/.test(ownerId))) {
      throw new ForbiddenException();
    }
    const format = file.mimetype === 'image/jpeg' ? 'jpg' : file.mimetype.slice(6);
    if (sensitive && this.configService.get('PRIVATE_UPLOAD_STORAGE') === 'database') {
      const ref = `${folder}/${ownerId}/db-${randomUUID()}.${format}`;
      return this.storePrivateImage(ref, ownerId!, data);
    }

    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        'Image storage is not configured.',
      );
    }

    const id = `${folder}/${ownerId}/${randomUUID()}`;
    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            ...(sensitive
              ? {
                  type: 'authenticated' as const,
                  public_id: `${this.baseFolder}/${id}`,
                  format,
                  overwrite: false,
                }
              : {
                  folder: `${this.baseFolder}/${folder}`,
                  transformation: [{ quality: 'auto', fetch_format: 'auto' }],
                }),
          },
          (error, uploaded) => {
            if (error || !uploaded) {
              return reject(error ?? new Error('Cloudinary upload failed'));
            }
            if (
              sensitive &&
              (uploaded.type !== 'authenticated' ||
                uploaded.public_id !== `${this.baseFolder}/${id}` ||
                uploaded.format !== format)
            ) {
              return reject(new ServiceUnavailableException('Private image storage unavailable'));
            }
            return resolve({
              secure_url: uploaded.secure_url,
              public_id: uploaded.public_id,
            });
          },
        );
        stream.end(file.buffer);
      },
    );

    if (sensitive) {
      const ref = `${id}.${format}`;
      return { publicId: ref, url: await this.privateDownload(ref, folder, ownerId!) };
    }
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }
}
