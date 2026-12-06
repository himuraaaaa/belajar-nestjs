import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

export interface Book {
  id: number; 
  title: string;
  author: string;
  year: number;
}

@Injectable()
export class BooksService {

  //Simulasi database dengan array
  private books: Book[] = [
    { id: 1, title: 'No Longer Human', author: 'Osamu Dazai', year: 2020 },
  ]

  create(createBookDto: CreateBookDto) {
    const newBook: Book = {
      id: this.books.length + 1, // Generate a new ID based on the length of the array
      ...createBookDto, // Spread the properties from the DTO
     };
     this.books.push(newBook);
    }

  findAll() {
    return this.books;
  }

  findOne(id: number) {
    const book = this.books.find((item) => item.id === id);
    if (!book) {
      //Otomatis akan mengembalikan status 404 jika data tidak ditemukan
      throw new NotFoundException(`Buku dengan ID ${id} tidak ditemukan`);
    }
    return book;
  }

  update(id: number, updateBookDto: UpdateBookDto) {
    const book = this.findOne(id);
    Object.assign(book, updateBookDto); // Update the book with the new properties
    return book;
  }

  remove(id: number) {
    const index = this.books.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException(`Buku dengan ID ${id} tidak ditemukan`);
    }
    const deleted = this.books.splice(index, 1); // Remove the book from the array
    return { message: `Buku dengan ID ${id} berhasil dihapus`, data: deleted[0] };
  }
}
