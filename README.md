# Belajar NestJS dari Fundamental

Panduan ini adalah catatan praktis untuk memulai proyek backend baru dengan **NestJS, TypeScript, PostgreSQL, dan Prisma 8**. Contoh yang dipakai adalah REST API sederhana untuk mengelola buku.

Gunakan urutan belajarnya seperti ini:

1. Siapkan proyek dan database.
2. Kenali alur request di NestJS.
3. Definisikan model data di Prisma contract.
4. Buat endpoint CRUD.
5. Jalankan dan uji aplikasi.

## 1. Prasyarat

- Node.js **22.12 atau lebih baru**. NestJS dan Prisma 8 menggunakan paket ESM.
- npm.
- PostgreSQL **18** untuk konfigurasi contract pada contoh ini (`postgres18` di `prisma.config.ts`).
- Editor kode, misalnya VS Code.

> Jika memakai versi PostgreSQL lain, sesuaikan `requiredCapabilities` di `prisma.config.ts` dan pastikan contract yang digunakan kompatibel.

## 2. Membuat proyek baru

Buat proyek NestJS dan pilih npm sebagai package manager:

```bash
npx @nestjs/cli new nama-proyek
cd nama-proyek
```

Inisialisasi Prisma 8 untuk PostgreSQL dari folder proyek:

```bash
npx prisma@latest orm init --yes --target postgres --authoring psl
```

Perintah tersebut menyiapkan konfigurasi Prisma, contract awal, runtime `db.ts`, dependensi, dan script untuk emit contract. Sesudah inisialisasi, cek `package.json` dan jalankan:

```bash
npm install
```

Jika membuat proyek dengan cara lain atau memilih versi paket secara manual, jangan mencampur versi paket Prisma 8. Ikuti versi yang dibuat oleh `prisma orm init`.

## 3. Menjalankan proyek ini

Jika repository ini sudah di-clone:

```bash
npm install
```

Salin `.env.example` menjadi `.env`, lalu isi URL PostgreSQL yang valid.

PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Contoh isi `.env`:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/NAMA_DATABASE"
```

Buat database PostgreSQL terlebih dahulu melalui `psql`, pgAdmin, atau alat yang biasa digunakan. Jangan commit `.env` atau membagikan URL database karena dapat berisi kredensial.

Contract dan runtime ada di `src/prisma/`. Untuk database lokal baru yang masih kosong, terapkan contract saat ini:

```bash
npx prisma db init
```

Kemudian jalankan server dalam mode watch:

```bash
npm run start:dev
```

Server menggunakan port `3000` secara default. Port dapat diubah lewat variabel `PORT`.

## 4. Struktur dasar proyek

```text
src/
  main.ts                    # bootstrap aplikasi dan konfigurasi global
  app.module.ts              # root module
  app.controller.ts          # contoh route /
  app.service.ts             # contoh business logic
  books/
    books.module.ts          # modul fitur buku
    books.controller.ts      # route HTTP /books
    books.service.ts         # business logic dan query database
    dto/
      create-book.dto.ts     # validasi payload untuk membuat buku
      update-book.dto.ts     # payload update, seluruh field opsional
  prisma/
    contract.prisma          # sumber model data
    contract.json            # artefak hasil emit; jangan edit manual
    contract.d.ts            # tipe hasil emit; jangan edit manual
    db.ts                    # client Prisma 8
    prisma.module.ts         # provider database NestJS
    prisma.service.ts        # wrapper client untuk dependency injection
prisma.config.ts             # konfigurasi contract dan target database
migrations/                  # snapshot dan migration Prisma 8
```

## 5. Fundamental NestJS

Alur sederhananya:

```text
HTTP request -> Controller -> Service -> Prisma client -> PostgreSQL
```

### Module

Module mengelompokkan controller dan provider sebuah fitur. Contohnya `BooksModule` mendaftarkan `BooksController` dan `BooksService`. Root module di `app.module.ts` menggabungkan module aplikasi.

### Controller

Controller memetakan URL dan HTTP method ke fungsi aplikasi. Contohnya `@Get()`, `@Post()`, `@Patch(':id')`, dan `@Delete(':id')` pada `BooksController`.

Controller sebaiknya menangani HTTP: membaca parameter/body dan memanggil service. Aturan bisnis dan akses database diletakkan di service.

### Service dan dependency injection

Service ditandai dengan `@Injectable()`. NestJS membuat instance-nya dan menyuntikkan dependency melalui constructor:

```typescript
constructor(private readonly prisma: PrismaService) {}
```

Provider harus didaftarkan atau diekspor oleh module yang sesuai. Di contoh ini, `PrismaModule` mengekspor `PrismaService` sebagai provider global.

### DTO dan validasi

DTO (Data Transfer Object) mendefinisikan bentuk data yang boleh masuk melalui request. `CreateBookDto` memakai decorator `class-validator`; contohnya `@IsString()`, `@IsNotEmpty()`, dan `@Min(1900)`.

`main.ts` memasang `ValidationPipe` global dengan:

- `whitelist: true` untuk membuang field yang tidak punya decorator validasi.
- `forbidNonWhitelisted: true` untuk menolak request yang mengandung field asing.

Kirim `year` sebagai angka JSON, bukan string:

```json
{
  "title": "Belajar NestJS",
  "author": "Nama Penulis",
  "year": 2025
}
```

## 6. Contract dan Prisma 8

Prisma 8 di proyek ini menggunakan **contract-first**. Sumber model data adalah `src/prisma/contract.prisma`; tipe query dan artefak runtime dihasilkan dari file ini.

Contoh model buku:

```prisma
// use prisma-8

model Book {
  id        Int      @id @default(autoincrement())
  title     String
  author    String
  year      Int
  createdAt DateTime @default(now())
  updatedAt DateTime @onCreate(now()) @onUpdate(now())
}
```

Setelah mengubah `contract.prisma`, generate ulang artefaknya:

```bash
npx prisma contract emit
```

Jangan mengedit `contract.json` atau `contract.d.ts` secara manual; keduanya dihasilkan dari contract. Untuk database lokal yang boleh disesuaikan tanpa menyimpan riwayat migration, gunakan:

```bash
npx prisma db update --dry-run
npx prisma db update
```

Untuk production, perubahan database harus melalui migration yang ditinjau:

```bash
npx prisma migration plan --name deskripsi_perubahan
npx prisma db migrate
```

Jangan gunakan `db update` untuk production yang wajib menjaga riwayat perubahan dengan migration. Jangan reset atau drop database untuk memperbaiki masalah contract atau migration.

### Prisma client

`src/prisma/db.ts` membuat client PostgreSQL satu kali. `PrismaService` mengekspos client tersebut ke NestJS melalui dependency injection. Service buku kemudian memakai ORM Prisma 8:

```typescript
this.prisma.client.orm.public.Book
```

Model tidak berada dalam namespace eksplisit, sehingga di PostgreSQL modelnya berada pada schema `public`. Karena itu aksesnya adalah `orm.public.Book`, bukan `orm.Book`.

Contoh query yang dipakai:

```typescript
// Buat satu buku
db.orm.public.Book.create({ title, author, year });

// Ambil semua buku
db.orm.public.Book.all();

// Cari satu buku berdasarkan id
db.orm.public.Book.first({ id });

// Update dan delete harus memakai filter
db.orm.public.Book.where({ id }).update({ title });
db.orm.public.Book.where({ id }).delete();
```

Di service yang sebenarnya, query dibuat melalui `this.prisma.client` dan operasi asynchronous ditunggu dengan `await` bila hasilnya perlu diperiksa sebelum dikembalikan.

## 7. REST API buku

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `POST` | `/books` | Membuat buku |
| `GET` | `/books` | Mengambil semua buku |
| `GET` | `/books/:id` | Mengambil satu buku |
| `PATCH` | `/books/:id` | Mengubah sebagian data buku |
| `DELETE` | `/books/:id` | Menghapus buku |

Swagger tersedia di:

```text
http://localhost:3000/api
```

Contoh request untuk membuat buku:

```http
POST http://localhost:3000/books
Content-Type: application/json
```

```json
{
  "title": "Belajar NestJS",
  "author": "Nama Penulis",
  "year": 2025
}
```

Contoh lain:

```http
GET    http://localhost:3000/books
GET    http://localhost:3000/books/1
PATCH  http://localhost:3000/books/1
DELETE http://localhost:3000/books/1
```

Body untuk `PATCH` boleh berisi sebagian field, misalnya:

```json
{
  "year": 2026
}
```

Jika ID tidak ditemukan, service melempar `NotFoundException`, yang dikirim NestJS sebagai HTTP `404`.

## 8. Menambah fitur baru

Gunakan pola yang sama untuk fitur baru, misalnya `authors`:

1. Tambahkan atau ubah model di `src/prisma/contract.prisma`.
2. Jalankan `npx prisma contract emit`.
3. Terapkan perubahan contract ke database dengan workflow yang sesuai: `db update` untuk database development atau migration untuk production.
4. Buat module, controller, service, dan DTO. Nest CLI dapat membuat kerangka awal:

   ```bash
   npx nest generate module authors
   npx nest generate controller authors
   npx nest generate service authors
   ```

5. Daftarkan module baru pada `AppModule` bila belum otomatis.
6. Inject service ke controller, dan inject dependency database ke service.
7. Tambahkan test untuk perilaku baru.

Pisahkan validasi request (DTO), HTTP routing (controller), business logic (service), dan akses data (Prisma client).

## 9. Perintah yang sering dipakai

| Tujuan | Perintah |
| --- | --- |
| Install dependency | `npm install` |
| Jalankan development server | `npm run start:dev` |
| Build TypeScript | `npm run build` |
| Jalankan hasil build | `npm run start:prod` |
| Jalankan unit test | `npm test` |
| Jalankan end-to-end test | `npm run test:e2e` |
| Emit Prisma contract | `npx prisma contract emit` |
| Verifikasi database sesuai contract | `npx prisma db verify` |

## 10. Catatan ESM dan troubleshooting

Proyek ini dikonfigurasi sebagai ESM. Untuk import file lokal di TypeScript, gunakan ekstensi `.js`, misalnya:

```typescript
import { AppModule } from './app.module.js';
```

TypeScript tetap dapat menemukan file `.ts` sumbernya, sementara Node.js membutuhkan ekstensi `.js` saat menjalankan hasil build. Menghilangkan ekstensi dapat menyebabkan `ERR_MODULE_NOT_FOUND` meskipun proses compile melaporkan nol error.

Masalah umum lainnya:

- **Gagal konek database:** pastikan PostgreSQL sedang berjalan, database sudah dibuat, dan `DATABASE_URL` di `.env` benar.
- **Model tidak dikenali TypeScript:** jalankan `npx prisma contract emit` setelah mengubah contract.
- **Validasi `year` gagal:** kirim angka JSON, misalnya `2025`, bukan string `"2025"`.
- **Error query saat database belum disiapkan:** terapkan contract ke database dengan workflow yang sesuai sebelum memakai endpoint CRUD.
- **Field request ditolak:** periksa DTO; dengan `forbidNonWhitelisted`, field tanpa decorator validasi tidak diterima.

## Referensi

- [Belajar NestJS Tahap 2: Autentikasi dengan JWT](./README-TAHAP-2.md)
- [Dokumentasi NestJS](https://docs.nestjs.com/)
- [Dokumentasi validasi NestJS](https://docs.nestjs.com/techniques/validation)
- [Dokumentasi Swagger NestJS](https://docs.nestjs.com/openapi/introduction)
- [Prisma 8 di proyek ini](./prisma-8.md)
