import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService], //Wajib di export agar bisa digunakan di module lain
})
export class PrismaModule {}
