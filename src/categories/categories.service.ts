import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCategoryDto: CreateCategoryDto) {
    return this.prisma.client.orm.public.Category.create(createCategoryDto);
  }

  async findAll() {
    return this.prisma.client.orm.public.Category
      .include('books')
      .all();
  }

  async findOne(id: number) {
    const category = await this.prisma.client.orm.public.Category
      .include('books')
      .first({ id });
    if (!category) {
      throw new NotFoundException(`Kategori dengan ID ${id} tidak ditemukan`);
    }
    return category;
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto) {
    await this.findOne(id); // Pastikan kategori ada sebelum melakukan update
    return this.prisma.client.orm.public.Category
      .where({ id })
      .update(updateCategoryDto);
  }

  async remove(id: number) {
    await this.findOne(id); // Pastikan kategori ada sebelum melakukan delete
    await this.prisma.client.orm.public.Category.where({ id }).delete();
    return { message: `Kategori dengan ID ${id} berhasil dihapus` };
  }
}
