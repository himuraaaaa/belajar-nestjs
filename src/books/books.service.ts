import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateCategory(categoryId?: number | null) {
    if (categoryId !== undefined && categoryId !== null) {
      const category = await this.prisma.client.orm.public.Category.first({ 
        id: categoryId 
      });

      if (!category) {
        throw new NotFoundException(
          `Kategori dengan ID ${categoryId} tidak ditemukan`
        );
      }
    }
  }


  async create(createBookDto: CreateBookDto) {
    await this.validateCategory(createBookDto.categoryId);
    return this.prisma.client.orm.public.Book.create(createBookDto);
  }
  
  async findAll() {
    return this.prisma.client.orm.public.Book
      .include('category')
      .all();
  }

  async findOne(id: number) {
    const book = await this.prisma.client.orm.public.Book
      .include('category')
      .first({ id });
    if (!book) {
      throw new NotFoundException(`Buku dengan ID ${id} tidak ditemukan`);
    }
    return book;
  }


  async update(id: number, updateBookDto: UpdateBookDto) {
    await this.findOne(id); // Pastikan buku ada sebelum melakukan update
    await this.validateCategory(updateBookDto.categoryId);
    return this.prisma.client.orm.public.Book
      .where({ id })
      .update(updateBookDto);
  }

  async remove(id: number) {
    await this.findOne(id); // Pastikan buku ada sebelum melakukan delete
    await this.prisma.client.orm.public.Book.where({ id }).delete();
    return { message: `Buku dengan ID ${id} berhasil dihapus` };
  }
}