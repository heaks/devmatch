import {
  Controller,
  Get,
  Query,
  Param,
  Post,
  Body,
  Put,
  Delete,
  HttpCode,
  HttpStatus,
  HttpException,
  NotFoundException,
  ParseUUIDPipe,
  ValidationPipe,
  UseGuards,
} from '@nestjs/common';
import type { UUID } from 'node:crypto';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfilesService } from './profiles.service.js';
import { ProfilesGuard } from './profiles.guard.js';

@Controller('profiles')
export class ProfilesController {
  constructor(private profilesService: ProfilesService) {}
  // GET /profiles
  @Get()
  findAll(@Query('age') age: number) {
    return this.profilesService.findAll();
  }

  // GET /profiles/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: UUID) {
    return this.profilesService.findOne(id);
  }

  // ⚠️ INTENTIONAL ROUTE CONFLICT (demo of routeConflictPolicy in main.ts).
  // SHADOW: GET /profiles/:id is declared above, so GET /profiles/random is
  // matched by findOne first (and fails ParseUUIDPipe with 400). This handler
  // is never reached; Nest logs a warning at startup because shadow: 'warn'.
  // Fix: declare static routes before parametric ones (move this above :id).
  @Get('random')
  findRandom() {
    const profiles = this.profilesService.findAll();
    return profiles[Math.floor(Math.random() * profiles.length)];
  }

  // ⚠️ INTENTIONAL ROUTE CONFLICT (demo), kept commented out on purpose.
  // DUPLICATE: same method + path as findOne above. With duplicate: 'error'
  // uncommenting it makes the app fail at startup with RouteConflictException.
  // @Get(':id')
  // findOneDuplicate(@Param('id', ParseUUIDPipe) id: UUID) {
  //   return this.profilesService.findOne(id);
  // }

  // POST /profiles
  @Post()
  create(@Body() createProfileDto: CreateProfileDto) {
    return this.profilesService.create(createProfileDto);
  }

  // PUT /profiles/:id
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: UUID,
    @Body() updatedProfile: UpdateProfileDto,
  ) {
    return this.profilesService.update(id, updatedProfile);
  }
  // DELETE /profiles/:id
  @Delete(':id')
  @UseGuards(ProfilesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: UUID) {
    return this.profilesService.remove(id);
  }
}