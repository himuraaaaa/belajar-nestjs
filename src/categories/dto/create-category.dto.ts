import { IsNotEmpty, IsString } from 'class-validator';

export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty({message: `Nama kategori wajib diisi`})
    name: string;
}
