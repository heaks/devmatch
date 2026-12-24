import { Module } from '@nestjs/common';
import { ProfilesController } from './profiles.controller.js';
import { ProfilesService } from './profiles.service.js';

@Module({
  controllers: [ProfilesController],
  providers: [ProfilesService],
  // Without exports ProfilesService is private to this module
  exports: [ProfilesService],
})
export class ProfilesModule {}
