import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createBookDto: CreateBookDto) {
    return this.prisma.client.orm.public.Book.create(createBookDto);
  }
  
  async findAll() {
    return this.prisma.client.orm.public.Book.all();
  }

  async findOne(id: number) {
    const book = await this.prisma.client.orm.public.Book.first({ id });
    if (!book) {
      throw new NotFoundException(`Buku dengan ID ${id} tidak ditemukan`);
    }
    return book;
  }


  async update(id: number, updateBookDto: UpdateBookDto) {
    await this.findOne(id); // Pastikan buku ada sebelum melakukan update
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