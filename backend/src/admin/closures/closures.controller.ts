import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { IsDateString } from 'class-validator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ClosuresService } from './closures.service';

class CreateClosureDto {
  @IsDateString({}, { message: 'La fecha debe ser YYYY-MM-DD.' })
  date!: string;
}

@Controller('admin/closures')
@Roles('ADMIN')
export class ClosuresController {
  constructor(private readonly closures: ClosuresService) {}

  @Get()
  getMonth(@Query('month') month: string) {
    return this.closures.getMonth(month);
  }

  @Post()
  @HttpCode(201)
  async createClosure(@Body() dto: CreateClosureDto) {
    await this.closures.createClosure(dto.date);
    return { date: dto.date };
  }

  @Delete(':date')
  @HttpCode(200)
  async deleteClosure(@Param('date') date: string) {
    await this.closures.deleteClosure(date);
    return { date };
  }
}
