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

@ApiTags('Opiniones')
@Controller('opiniones')
export class OpinionesController {
  constructor(private readonly opinionesService: OpinionesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una opinión sobre un libro comprado' })
  create(@Body() createOpinionDto: CreateOpinionDto) {
    return this.opinionesService.create(createOpinionDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas las opiniones' })
  @ApiQuery({ name: 'libroId', required: false, type: Number })
  @ApiQuery({ name: 'editorialId', required: false, type: Number })
  @ApiQuery({ name: 'usuarioId', required: false, type: Number })
  findAll(
    @Query('libroId') libroId?: string,
    @Query('editorialId') editorialId?: string,
    @Query('usuarioId') usuarioId?: string,
  ) {
    return this.opinionesService.findAll(
      libroId ? Number(libroId) : undefined,
      editorialId ? Number(editorialId) : undefined,
      usuarioId ? Number(usuarioId) : undefined,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una opinión por ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.opinionesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una opinión' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateOpinionDto: UpdateOpinionDto,
  ) {
    return this.opinionesService.update(id, updateOpinionDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una opinión' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.opinionesService.remove(id);
  }
}