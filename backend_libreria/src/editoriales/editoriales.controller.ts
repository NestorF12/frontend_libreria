import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  // UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EditorialesService } from './editoriales.service';
import { CreateEditorialDto } from './dto/create-editorial.dto';
import { UpdateEditorialDto } from './dto/update-editorial.dto';
// import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
// import { RolesGuard } from 'src/auth/guards/roles.guard';
// import { Roles } from 'src/auth/decorators/roles.decorator';

@ApiTags('editoriales')
@Controller('editoriales')
export class EditorialesController {
  constructor(private readonly editorialesService: EditorialesService) {}

  @Post()
  // @ApiBearerAuth()
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles('vendedor')
  @ApiOperation({ summary: 'Crear una nueva editorial' })
  create(@Body() createEditorialDto: CreateEditorialDto) {
    return this.editorialesService.create(createEditorialDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas las editoriales' })
  findAll() {
    return this.editorialesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una editorial por ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.editorialesService.findOne(id);
  }

  @Patch(':id')
  // @ApiBearerAuth()
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles('vendedor')
  @ApiOperation({ summary: 'Actualizar una editorial existente' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEditorialDto: UpdateEditorialDto,
  ) {
    return this.editorialesService.update(id, updateEditorialDto);
  }

  @Delete(':id')
  // @ApiBearerAuth()
  // @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles('vendedor')
  @ApiOperation({ summary: 'Eliminar una editorial por ID' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.editorialesService.remove(id);
  }
}