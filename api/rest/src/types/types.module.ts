import { Module } from '@nestjs/common';
import { TypesService } from './types.service';
import { TypesController } from './types.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Type } from './entities/type.entity';
import { Banner } from './entities/banner.entity';
import { Attachment } from 'src/common/entities/attachment.entity';
import { UploadsModule } from 'src/uploads/uploads.module';

@Module({
    imports: [TypeOrmModule.forFeature([Type, Banner, Attachment]),
  UploadsModule],
  controllers: [TypesController],
  providers: [TypesService],
  exports: [TypeOrmModule], // so other modules can use it
})
export class TypesModule {}
