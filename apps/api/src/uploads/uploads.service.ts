import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

const ALLOWED_FOLDERS = [
  'avatars',
  'salons/logos',
  'salons/covers',
  'salons/gallery',
  'services',
  'ai-styles',
] as const;
type UploadFolder = (typeof ALLOWED_FOLDERS)[number];

@Injectable()
export class UploadsService {
  private readonly isConfigured: boolean;
  private readonly baseFolder: string;

  constructor(private readonly configService: ConfigService) {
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

  async uploadImage(file: Express.Multer.File, folder: string = 'avatars') {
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

    const safeFolder: UploadFolder = ALLOWED_FOLDERS.includes(folder as UploadFolder)
      ? (folder as UploadFolder)
      : 'avatars';

    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in environment variables or provide a direct image URL.',
      );
    }

    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `${this.baseFolder}/${safeFolder}`,
            resource_type: 'image',
            transformation: [{ quality: 'auto', fetch_format: 'auto' }],
          },
          (error, uploaded) => {
            if (error || !uploaded) {
              return reject(error ?? new Error('Cloudinary upload failed'));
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

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }
}
