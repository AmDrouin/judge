import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  createClubSchema,
  createMessageSchema,
  createRoomSchema,
  createThreadSchema,
  type Club,
  type ClubDetail,
  type Conversation,
  type Message,
  type RealtimeTicket,
} from '@judge/shared';
import type { z } from 'zod';
import { PlusGuard } from '../billing/plus.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { Authenticated, CurrentViewer, type Viewer } from '../identity/auth.guard.js';
import { CommunityService } from './community.service.js';

@Controller('v1')
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Get('films/:id/threads')
  threads(@Param('id', ParseUUIDPipe) id: string): Promise<Conversation[]> {
    return this.community.filmThreads(id);
  }

  @Post('films/:id/threads')
  @Authenticated()
  createThread(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(createThreadSchema)) body: z.output<typeof createThreadSchema>,
  ) {
    return this.community.createThread(viewer.id, id, body);
  }

  @Get('conversations/:id')
  conversation(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer | null,
  ): Promise<Conversation> {
    return this.community.get(id, viewer?.id ?? null);
  }

  @Get('conversations/:id/messages')
  messages(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer | null,
  ): Promise<Message[]> {
    return this.community.messages(id, viewer?.id ?? null);
  }

  @Post('conversations/:id/messages')
  @Authenticated()
  post(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(createMessageSchema)) body: z.output<typeof createMessageSchema>,
  ) {
    return this.community.post(id, viewer.id, body);
  }

  /** Called by the WebSocket gateway (with the member's cookie) before joining a room. */
  @Get('conversations/:id/realtime-ticket')
  @Authenticated()
  ticket(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentViewer() viewer: Viewer,
  ): Promise<RealtimeTicket> {
    return this.community.realtimeTicket(id, viewer.id);
  }

  @Get('clubs')
  clubs(@CurrentViewer() viewer: Viewer | null): Promise<Club[]> {
    return this.community.clubs(viewer?.id ?? null);
  }

  /** Creating a club is a Judge+ feature (entitlement), not a role. */
  @Post('clubs')
  @Authenticated()
  @UseGuards(PlusGuard)
  createClub(
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(createClubSchema)) body: z.output<typeof createClubSchema>,
  ) {
    return this.community.createClub(viewer.id, body);
  }

  @Get('clubs/:slug')
  club(@Param('slug') slug: string, @CurrentViewer() viewer: Viewer | null): Promise<ClubDetail> {
    return this.community.club(slug, viewer?.id ?? null);
  }

  @Put('clubs/:slug/membership')
  @Authenticated()
  @HttpCode(204)
  join(@Param('slug') slug: string, @CurrentViewer() viewer: Viewer) {
    return this.community.join(slug, viewer.id);
  }

  @Delete('clubs/:slug/membership')
  @Authenticated()
  @HttpCode(204)
  leave(@Param('slug') slug: string, @CurrentViewer() viewer: Viewer) {
    return this.community.leave(slug, viewer.id);
  }

  @Post('clubs/:slug/rooms')
  @Authenticated()
  createRoom(
    @Param('slug') slug: string,
    @CurrentViewer() viewer: Viewer,
    @Body(new ZodPipe(createRoomSchema)) body: z.output<typeof createRoomSchema>,
  ) {
    return this.community.createRoom(slug, viewer.id, body);
  }

  @Get('me/rooms')
  @Authenticated()
  myRooms(@CurrentViewer() viewer: Viewer): Promise<Conversation[]> {
    return this.community.myRooms(viewer.id);
  }
}
