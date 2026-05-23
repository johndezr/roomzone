import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Request } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminService } from './admin.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('admin')
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  listUsers(@Query('includeInactive') includeInactive?: string) {
    return this.adminService.listUsers(includeInactive === 'true');
  }

  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.adminService.createUser(dto);
  }

  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.adminService.updateUser(id, dto);
  }

  @Post('users/:id/reset-password')
  @HttpCode(200)
  resetPassword(@Param('id') id: string) {
    return this.adminService.resetPassword(id);
  }

  @Post('users/:id/deactivate')
  @HttpCode(200)
  deactivate(
    @Param('id') id: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.adminService.deactivateUser(id, req.user.id);
  }

  @Post('users/:id/activate')
  @HttpCode(200)
  activate(@Param('id') id: string) {
    return this.adminService.activateUser(id);
  }
}
