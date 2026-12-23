import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import type { UUID } from 'node:crypto';
import { CreateMatchDto } from './dto/create-match.dto.js';
import { MatchesService } from './matches.service.js';

@Controller('matches')
export class MatchesController {
  constructor(private matchesService: MatchesService) {}

  // GET /matches?profileId=...
  @Get()
  findAll(
    @Query('profileId', new ParseUUIDPipe({ optional: true })) profileId?: UUID,
  ) {
    return this.matchesService.findAll(profileId);
  }

  // GET /matches/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: UUID) {
    return this.matchesService.findOne(id);
  }

  // POST /matches
  @Post()
  create(@Body() createMatchDto: CreateMatchDto) {
    return this.matchesService.create(createMatchDto);
  }

  // DELETE /matches/:id
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: UUID) {
    return this.matchesService.remove(id);
  }
}
