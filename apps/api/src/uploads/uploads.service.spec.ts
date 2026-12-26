import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@stylehub/shared';
import { v2 as cloudinary, UploadApiOptions, UploadResponseCallback } from 'cloudinary';
import { SupportController } from '../support/support.module';
import { UploadsService } from './uploads.service';

const file = {
  mimetype: 'image/jpeg',
  size: 12,
  buffer: Buffer.from([255, 216, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
} as Express.Multer.File;
const customer = { id: 'user1', role: UserRole.CUSTOMER, email: '', name: '' };
const config = new ConfigService({
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: 'test-secret',
  CLOUDINARY_FOLDER: 'test',
});
const uploads = new UploadsService(config, {} as never);
// Select the options + callback overload rather than the callback-only overload.
const uploader: {
  upload_stream: (options: UploadApiOptions, done: UploadResponseCallback) => unknown;
} = cloudinary.uploader;
const ref = 'support-evidence/user1/11111111-1111-4111-8111-111111111111.jpg';

afterEach(() => jest.restoreAllMocks());

function databaseUploads(usedBytes = 0n) {
  const privateImage = { create: jest.fn(), findFirst: jest.fn() };
  const tx = { privateImage, $queryRaw: jest.fn().mockResolvedValue([{ bytes: usedBytes }]) };
  const db = { privateImage, $transaction: jest.fn((fn) => fn(tx)) };
  const service = new UploadsService(
    new ConfigService({ PRIVATE_UPLOAD_STORAGE: 'database', PRIVATE_UPLOAD_BUDGET_MB: 1 }),
    db as never,
  );
  return { service, privateImage, db };
}

it.each(['support-evidence', 'ai-styles'] as const)(
  'stores and reads %s bytes only under the authenticated owner in database mode',
  async (folder) => {
    const { service, privateImage, db } = databaseUploads();
    const cloud = jest.spyOn(uploader, 'upload_stream');
    const stored = await service.uploadImage(file, folder, customer.id);
    expect(stored.publicId.startsWith(folder + '/user1/db-')).toBe(true);
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
    expect(privateImage.create).toHaveBeenCalledWith({
      data: { ref: stored.publicId, ownerId: customer.id, content: new Uint8Array(file.buffer) },
      select: { ref: true },
    });
    expect(cloud).not.toHaveBeenCalled();
    await expect(service.privateDownload(stored.publicId, folder, 'other')).rejects.toThrow(ForbiddenException);
    expect(privateImage.findFirst).not.toHaveBeenCalled();
    privateImage.findFirst.mockResolvedValueOnce({ content: file.buffer });
    await expect(service.privateDownload(stored.publicId, folder, customer.id)).resolves.toEqual(
      'data:image/jpeg;base64,' + file.buffer.toString('base64'),
    );
    expect(privateImage.findFirst).toHaveBeenCalledWith({
      where: { ref: stored.publicId, ownerId: customer.id },
      select: { content: true },
    });
  },
);

it('rejects fabricated evidence, missing rows and a full database without fallback', async () => {
  const { service, privateImage } = databaseUploads(1048576n);
  const missing = ref.replace('/1111', '/db-1111');
  await expect(service.checkEvidence(missing, customer.id)).rejects.toThrow(ForbiddenException);
  await expect(service.privateDownload(missing, 'support-evidence', customer.id)).rejects.toThrow(ForbiddenException);
  await expect(service.uploadImage(file, 'ai-styles', customer.id)).rejects.toThrow(ServiceUnavailableException);
  expect(privateImage.create).not.toHaveBeenCalled();
});

it('never falls back to public avatars for a typo or accepts unauthenticated private uploads', async () => {
  await expect(uploads.uploadImage(file, 'support/evidence', 'user1')).rejects.toThrow(
    BadRequestException,
  );
  await expect(uploads.uploadImage(file, 'ai-styles')).rejects.toThrow(ForbiddenException);
});

it.each(['ai-styles', 'support-evidence'])(
  'requires authenticated storage for %s',
  async (folder) => {
    const upload = jest.spyOn(uploader, 'upload_stream').mockImplementation(
      (options, done) =>
        ({
          end: () =>
            done!(undefined, {
              type: 'authenticated',
              public_id: options!.public_id,
              format: 'jpg',
              secure_url: 'https://example.org/not-for-delivery',
            } as never),
        }) as never,
    );
    const result = await uploads.uploadImage(file, folder, 'user1');
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'authenticated',
        overwrite: false,
        public_id: expect.stringContaining('test/' + folder + '/user1/'),
      }),
      expect.any(Function),
    );
    const params = new URL(result.url).searchParams;
    expect(params.get('type')).toBe('authenticated');
    expect(params.get('signature')).toBeTruthy();
    expect(Number(params.get('expires_at'))).toBeCloseTo(Date.now() / 1000 + 120, -1);
  },
);

it('does not return an unexpected public upload result', async () => {
  jest.spyOn(uploader, 'upload_stream').mockImplementation(
    (_options, done) =>
      ({
        end: () => done!(undefined, { type: 'upload' } as never),
      }) as never,
  );
  await expect(uploads.uploadImage(file, 'ai-styles', 'user1')).rejects.toThrow(
    ServiceUnavailableException,
  );
});

it('rejects public links, wrong owners and cross-folder substitutions on create and reply', async () => {
  const controller = new SupportController({} as never, uploads);
  for (const image of [
    'https://res.cloudinary.com/example/image/upload/test.jpg',
    ref.replace('user1', 'user2'),
    ref.replace('support-evidence', 'ai-styles'),
  ]) {
    await expect(
      controller.create(customer, { salonId: 's', category: 'Order', body: 'test', image }),
    ).rejects.toThrow(ForbiddenException);
    await expect(controller.respond('t', customer, { body: 'test', image })).rejects.toThrow(
      ForbiddenException,
    );
  }
  await expect(uploads.privateDownload(ref, 'ai-styles', 'user1')).rejects.toThrow(ForbiddenException);
  await expect(uploads.privateDownload(ref, 'support-evidence', 'user2')).rejects.toThrow(
    ForbiddenException,
  );
});

it('scopes downloads by ticket and signs only the stored author’s reference', async () => {
  const findFirst = jest
    .fn()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ image: ref, authorId: 'user1' });
  const controller = new SupportController({ supportMessage: { findFirst } } as never, uploads);
  await expect(controller.attachment('message', customer)).rejects.toThrow(ForbiddenException);
  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { id: 'message', ticket: { customerId: 'user1' } },
    }),
  );
  const result = await controller.attachment('message', {
    ...customer,
    id: 'owner',
    role: UserRole.SALON_OWNER,
  });
  expect(new URL(result.url).searchParams.get('public_id')).toBe('test/' + ref.slice(0, -4));
});
