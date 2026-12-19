import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  HairLengthCategory,
  HairstyleCategory,
  HairTextureCategory,
  HairTypeCategory,
  MaintenanceLevel,
} from '@prisma/client';
import {
  AiChatRequestInput,
  aiChatRequestSchema,
  RecommendHairstylesInput,
  recommendHairstylesSchema,
  RecommendSalonsInput,
  recommendSalonsSchema,
  SaveAiStyleResultInput,
  saveAiStyleResultSchema,
  UpdateFaceAnalysisInput,
  updateFaceAnalysisSchema,
  UserRole,
} from '@stylehub/shared';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AiService } from './ai.service';

@ApiTags('AI Style Studio')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Public()
  @Get('capabilities')
  @ApiOperation({ summary: 'Check Python AI service health and active real vs demo providers' })
  async getCapabilities() {
    const data = await this.aiService.getCapabilities();
    return { data };
  }

  @Public()
  @Get('hairstyles')
  @ApiOperation({ summary: 'List Men and Women hairstyles with attribute filters' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'category', required: false, enum: HairstyleCategory })
  @ApiQuery({ name: 'hairLength', required: false, enum: HairLengthCategory })
  @ApiQuery({ name: 'hairTexture', required: false, enum: HairTextureCategory })
  @ApiQuery({ name: 'hairType', required: false, enum: HairTypeCategory })
  @ApiQuery({ name: 'maintenance', required: false, enum: MaintenanceLevel })
  async listHairstyles(
    @Query('search') search?: string,
    @Query('category') category?: HairstyleCategory,
    @Query('hairLength') hairLength?: HairLengthCategory,
    @Query('hairTexture') hairTexture?: HairTextureCategory,
    @Query('hairType') hairType?: HairTypeCategory,
    @Query('maintenance') maintenance?: MaintenanceLevel,
  ) {
    const data = await this.aiService.listHairstyles({
      search,
      category,
      hairLength,
      hairTexture,
      hairType,
      maintenance,
    });
    return { data };
  }

  @Post('face-analysis')
  @ApiBearerAuth('access-token')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 8 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload portrait for CV facial landmark and face shape analysis' })
  async analyzeFace(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('consentGranted') consentGranted?: string,
    @Body('saveToHistory') saveToHistory?: string,
    @Body('imageReference') imageReference?: string,
  ) {
    const data = await this.aiService.analyzeFace({
      userId: user.id,
      file,
      consentGranted: consentGranted === 'true' || consentGranted === '1',
      saveToHistory: saveToHistory === 'true' || saveToHistory === '1',
      imageReference: imageReference || null,
    });
    return { message: 'Face shape analysis completed', data };
  }

  @Get('face-analysis/my')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List authenticated user face shape analyses' })
  async listMyAnalyses(@CurrentUser() user: RequestUser) {
    const data = await this.aiService.listMyAnalyses(user.id);
    return { data };
  }

  @Patch('face-analysis/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Manually override detected face shape' })
  async correctFaceAnalysis(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFaceAnalysisSchema)) body: UpdateFaceAnalysisInput,
  ) {
    const data = await this.aiService.correctFaceAnalysis(user.id, id, body);
    return { message: 'Face shape updated', data };
  }

  @Delete('face-analysis/:id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete saved face analysis record' })
  async deleteAnalysis(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ) {
    const data = await this.aiService.deleteAnalysis(user.id, id);
    return { message: 'Face analysis deleted', data };
  }

  @Post('try-on')
  @ApiBearerAuth('access-token')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 8 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Start asynchronous virtual hairstyle try-on job' })
  async startTryOn(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('hairstyleId') hairstyleId: string,
    @Body('consentGranted') consentGranted?: string,
  ) {
    const data = await this.aiService.startTryOnJob({
      userId: user.id,
      file,
      hairstyleId: hairstyleId || 'textured-crop',
      consentGranted: consentGranted === 'true' || consentGranted === '1',
    });
    return { message: 'Try-on job queued', data };
  }

  @Get('try-on/jobs/:jobId')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Check virtual try-on job status and preview image' })
  async getTryOnJob(
    @Param('jobId') jobId: string,
  ) {
    const data = await this.aiService.getTryOnJobStatus(jobId);
    return { data };
  }

  @Public()
  @Post('recommendations/hairstyles')
  @ApiOperation({ summary: 'Generate personalized hairstyle recommendations with database salon services' })
  async recommendHairstyles(
    @Body(new ZodValidationPipe(recommendHairstylesSchema)) body: RecommendHairstylesInput,
  ) {
    const data = await this.aiService.recommendHairstyles(body);
    return { data };
  }

  @Post('recommendations/salons')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Score and recommend real database salons matching a hairstyle' })
  async recommendSalons(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(recommendSalonsSchema)) body: RecommendSalonsInput,
  ) {
    const data = await this.aiService.recommendSalons(user.id, body);
    return { data };
  }

  @Get('styles')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'List customer saved AI hairstyle previews (My AI Styles)' })
  async listSavedStyles(@CurrentUser() user: RequestUser) {
    const data = await this.aiService.listSavedStyles(user.id);
    return { data };
  }

  @Post('styles/save')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Explicitly save generated hairstyle try-on to My AI Styles' })
  async saveStyleResult(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(saveAiStyleResultSchema)) body: SaveAiStyleResultInput,
  ) {
    const data = await this.aiService.saveStyleResult(user.id, body);
    return { message: 'Style saved to My AI Styles', data };
  }

  @Patch('styles/:id/favorite')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Toggle favorite on a saved AI hairstyle result' })
  async toggleFavorite(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ) {
    const data = await this.aiService.toggleStyleFavorite(user.id, id);
    return { message: 'Favorite updated', data };
  }

  @Delete('styles/:id')
  @ApiBearerAuth('access-token')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Delete saved AI hairstyle preview and associated image reference' })
  async deleteSavedStyle(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ) {
    const data = await this.aiService.deleteSavedStyle(user.id, id);
    return { message: 'Saved style deleted', data };
  }

  @Post('chat')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Chat with StyleHub AI Assistant backed by live products & salons' })
  async chatWithAssistant(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(aiChatRequestSchema)) body: AiChatRequestInput,
  ) {
    const data = await this.aiService.chatWithAssistant(user.id, body);
    return { data };
  }

  @Get('chats')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List customer AI Assistant conversations' })
  async listMyChats(@CurrentUser() user: RequestUser) {
    const data = await this.aiService.listMyChats(user.id);
    return { data };
  }

  @Get('chats/:chatId')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get messages for an AI Assistant conversation' })
  async getChatById(
    @CurrentUser() user: RequestUser,
    @Param('chatId') chatId: string,
  ) {
    const data = await this.aiService.getChatById(user.id, chatId);
    return { data };
  }

  @Delete('chats/:chatId')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete an AI Assistant conversation' })
  async deleteChat(
    @CurrentUser() user: RequestUser,
    @Param('chatId') chatId: string,
  ) {
    const data = await this.aiService.deleteChat(user.id, chatId);
    return { message: 'Conversation deleted', data };
  }
}
