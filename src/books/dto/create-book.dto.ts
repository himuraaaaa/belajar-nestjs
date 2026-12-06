import { IsString, IsNotEmpty, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateBookDto {
    @IsString()
    @IsNotEmpty({message: `Judul buku wajib diisi`})
    title: string;

    @IsString()
    @IsNotEmpty({message: `Nama penulis wajib diisi`})
    author: string;

    @IsNumber()
    @Min(1900, {message: `Tahun terbit harus lebih besar dari 1900`})
    year: number;

    @IsNumber()
    @IsOptional()
    categoryId?: number;
}
