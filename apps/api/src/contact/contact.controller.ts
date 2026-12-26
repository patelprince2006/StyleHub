import { Throttle } from '@nestjs/throttler';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ContactFormInput, contactFormSchema } from '@stylehub/shared';
import { Public } from '../common/decorators/public.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Public')
@Controller('contact')
export class ContactController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit a public support or partnership inquiry' })
  async submitContact(
    @Body(new ZodValidationPipe(contactFormSchema)) body: ContactFormInput,
  ) {
    const saved = await this.prisma.contactMessage.create({
      data: {
        name: body.name,
        email: body.email,
        subject: body.subject,
        message: body.message,
      },
    });

    return {
      message: 'Thank you for contacting StyleHub. Our concierge team has received your inquiry.',
      data: { id: saved.id, createdAt: saved.createdAt },
    };
  }
}
