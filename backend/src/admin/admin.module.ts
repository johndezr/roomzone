import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { ClosuresController } from './closures/closures.controller';
import { ClosuresService } from './closures/closures.service';
import { EmailModule } from '../email/email.module';
import { HolidaysService } from '../bookings/holidays.service';

@Module({
  imports: [EmailModule],
  controllers: [AdminController, ClosuresController],
  providers: [AdminService, ClosuresService, HolidaysService],
})
export class AdminModule {}
