import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OpinionesService } from './opiniones.service';
import { CreateOpinionDto } from './dto/create-opinion.dto';
import { UpdateOpinionDto } from './dto/update-opinion.dto';

@ApiTags('opiniones')
@Controller('opiniones')
export class OpinionesController {
  constructor(private readonly opinionesService: OpinionesService) {}

  @Post()
  @ApiOperation({
    summary: 'Crear una opinión vinculada a usuario, libro y editorial',
  })
  create(@Body() createOpinionDto: CreateOpinionDto) {
    return this.opinionesService.create(createOpinionDto);
  }

  @Get()
  @ApiQuery({ name: 'libroId', required: false, type: Number })
  @ApiQuery({ name: 'editorialId', required: false, type: Number })
  @ApiQuery({ name: 'usuarioId', required: false, type: Number })
  @ApiOperation({ summary: 'Listar opiniones con filtros opcionales' })
  findAll(
    @Query('libroId', new ParseIntPipe({ optional: true })) libroId?: number,
    @Query('editorialId', new ParseIntPipe({ optional: true }))
    editorialId?: number,
    @Query('usuarioId', new ParseIntPipe({ optional: true })) usuarioId?: number,
  ) {
    return this.opinionesService.findAll(libroId, editorialId, usuarioId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una opinión por ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.opinionesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una opinión existente' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateOpinionDto: UpdateOpinionDto,
  ) {
    return this.opinionesService.update(id, updateOpinionDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una opinión por ID' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.opinionesService.remove(id);
  }
}