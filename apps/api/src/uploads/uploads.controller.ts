import { Throttle } from '@nestjs/throttler';
import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { UploadsService } from './uploads.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Uploads')
@ApiBearerAuth('access-token')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Get('ai-style')
  @Header('Cache-Control', 'private, no-store')
  async aiStyle(@CurrentUser('id') userId: string, @Query('ref') ref: string) {
    return { url: await this.uploadsService.privateDownload(ref, 'ai-styles', userId) };
  }

  // Older API versions silently stored unknown folders as public avatars.
  // A dedicated path makes new clients fail closed during a rolling deploy.
  @Post(['image', 'private/:privateFolder'])
  @Header('Cache-Control', 'private, no-store')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Upload a public image or authenticated AI style or support attachment',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadImage(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder?: string,
    @Param('privateFolder') privateFolder?: string,
  ) {
    if (privateFolder !== undefined && !['ai-styles', 'support-evidence'].includes(privateFolder)) {
      throw new BadRequestException('Invalid private folder');
    }
    const data = await this.uploadsService.uploadImage(file, privateFolder ?? folder, userId);
    return {
      message: 'Image uploaded successfully',
      data,
    };
  }
}
