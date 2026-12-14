import { Module } from '@nestjs/common';
import { MemberSearchController, SocialController } from './social.controller.js';

@Module({ controllers: [SocialController, MemberSearchController] })
export class SocialModule {}
