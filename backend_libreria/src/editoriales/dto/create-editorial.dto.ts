import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateEditorialDto {
  @ApiProperty({ example: 'Editorial Planeta' })
  @IsNotEmpty({ message: 'El nombre de la editorial es obligatorio' })
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @MaxLength(120, { message: 'El nombre no debe exceder 120 caracteres' })
  readonly nombre: string;

  @ApiProperty({ example: 'Barcelona' })
  @IsNotEmpty({ message: 'La ciudad es obligatoria' })
  @IsString({ message: 'La ciudad debe ser una cadena de texto' })
  @MaxLength(80, { message: 'La ciudad no debe exceder 80 caracteres' })
  readonly ciudad: string;

  @ApiProperty({ example: 'España' })
  @IsNotEmpty({ message: 'El país es obligatorio' })
  @IsString({ message: 'El país debe ser una cadena de texto' })
  @MaxLength(80, { message: 'El país no debe exceder 80 caracteres' })
  readonly pais: string;

  @ApiProperty({ example: 'Av. Diagonal 662-664' })
  @IsNotEmpty({ message: 'La dirección es obligatoria' })
  @IsString({ message: 'La dirección debe ser una cadena de texto' })
  @MaxLength(200, { message: 'La dirección no debe exceder 200 caracteres' })
  readonly direccion: string;

  @ApiProperty({ example: '+34 934 928 000' })
  @IsNotEmpty({ message: 'El número telefónico es obligatorio' })
  @IsString({ message: 'El número telefónico debe ser una cadena de texto' })
  @MaxLength(30, { message: 'El número telefónico no debe exceder 30 caracteres' })
  readonly telefono: string;

  @ApiProperty({ example: 'contacto@editorialplaneta.com' })
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido' })
  @MaxLength(120, { message: 'El correo electrónico no debe exceder 120 caracteres' })
  readonly correo: string;
}