import { NotificationsService } from './notifications.service';
import { UploadsService } from '../uploads/uploads.service';
import { ConfigService } from '@nestjs/config';

it('keeps appointment and customer details out of branch rooms', () => {
  const emitToSalon = jest.fn();
  const service = new NotificationsService(
    {} as never,
    { emitToSalon } as never,
    new ConfigService(),
  );
  service.emitBookingEventToSalon('east', {
    customer: { email: 'private@example.invalid' },
    notes: 'private',
  });
  expect(emitToSalon).toHaveBeenCalledWith('east', 'booking:updated', { salonId: 'east' });
});
it('rejects mismatched image content before uploading', async () => {
  const service = new UploadsService(new ConfigService(), {} as never);
  await expect(
    service.uploadImage({
      mimetype: 'image/png',
      size: 30,
      buffer: Buffer.from('invalid image content'),
    } as Express.Multer.File),
  ).rejects.toThrow('does not match');
});
