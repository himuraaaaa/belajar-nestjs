# Belajar NestJS Tahap 2: Autentikasi dengan JWT

Tahap ini melanjutkan panduan fundamental di [README.md](./README.md). Kita menambahkan fitur register dan login, menyimpan password dengan aman, menerbitkan JWT, lalu memakai guard untuk membatasi endpoint.

Contoh mengikuti struktur proyek ini: NestJS, Prisma 8, PostgreSQL, `class-validator`, `bcrypt`, `@nestjs/jwt`, dan Passport.

## Hasil yang akan dibuat

```text
POST /auth/register    -> daftarkan akun
POST /auth/login       -> verifikasi password, kembalikan access token
Authorization: Bearer <token> -> akses endpoint yang dilindungi
```

Alur request:

```text
Request -> Controller -> AuthService -> Prisma / bcrypt / JwtService
                                      -> JWT Strategy -> Guard untuk route privat
```

**Authentication** menjawab “siapa pengguna ini?” **Authorization** menjawab “apa yang boleh dilakukan pengguna ini?” Tahap ini membuat authentication dasar; role dan aturan kepemilikan data belum diterapkan.

## 1. Prasyarat

- Proyek dan database sudah mengikuti [tahap fundamental](./README.md).
- Model `User` sudah ada di contract Prisma.
- `.env` sudah berisi `DATABASE_URL` dan `JWT_SECRET`.
- Dependency auth terpasang.

Dependency yang digunakan dalam proyek ini sudah ada di `package.json`. Untuk proyek baru, paket utamanya:

```bash
npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcrypt
npm install -D @types/bcrypt @types/passport-jwt
```

## 2. Siapkan secret JWT

JWT ditandatangani dengan secret yang harus sama saat membuat dan memverifikasi token. Buat nilai acak; jangan menulis secret langsung di source code.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Tambahkan hasilnya ke `.env`:

```dotenv
JWT_SECRET="ganti-dengan-hasil-random"
```

Jangan commit `.env`, membagikan secret, atau mengirimkannya ke Git. Di proyek ini `.env` diabaikan Git dan dimuat melalui `dotenv/config` di runtime Prisma. Restart server setelah mengubah `.env`.

## 3. Tambahkan model User ke contract

Model `User` menyimpan email unik dan password hash:

```prisma
model User {
  id        Int      @id @default(autoincrement())
  name      String
  email     String   @unique
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @onCreate(now()) @onUpdate(now())
}
```

Sumber model adalah `src/prisma/contract.prisma`. Setelah mengubahnya, emit ulang artefak:

```bash
npx prisma contract emit
```

Untuk database development lokal, tinjau lalu terapkan perubahan contract:

```bash
npx prisma db update --dry-run
npx prisma db update
```

Untuk production, gunakan migration yang direncanakan dan ditinjau; jangan menerapkan perubahan langsung dengan `db update`.

## 4. DTO: validasi input

DTO membatasi format body yang diterima. Contoh ringkas untuk registrasi:

```typescript
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}
```

Pakai `IsEmail` dengan huruf besar karena itu decorator `class-validator`. Di proyek ini DTO register dan login ada di [auth.dto.ts](./src/auth/dto/auth.dto.ts). `ValidationPipe` global di `main.ts` akan menjalankan validasi sebelum controller menerima body.

Minimum password saat ini 6 karakter untuk latihan. Untuk aplikasi sungguhan, gunakan kebijakan password yang lebih kuat dan pertimbangkan validasi tambahan.

## 5. AuthModule dan dependency injection

`AuthModule` menggabungkan:

- `AuthController` untuk route `/auth`.
- `AuthService` untuk logika register dan login.
- `JwtModule` untuk menandatangani token.
- `PassportModule` dan `JwtStrategy` untuk memverifikasi token.

Module harus diimpor oleh `AppModule`. Proyek ini sudah melakukannya di `src/app.module.ts`.

Pastikan `JWT_SECRET` tersedia saat `JwtModule.register()` dan `JwtStrategy` dibuat. Jangan gunakan secret kosong atau nilai contoh di production.

## 6. Register: simpan password sebagai hash

`AuthService.register()` pada proyek ini melakukan langkah berikut:

1. Mencari apakah email sudah dipakai.
2. Jika sudah ada, melempar `ConflictException` (HTTP 409).
3. Membuat hash password menggunakan `bcrypt.hash(password, 10)`.
4. Menyimpan nama, email, dan **hash** password ke database.
5. Menghapus properti password dari object hasil sebelum mengembalikannya.

Password asli tidak boleh disimpan atau dikembalikan oleh API. `bcrypt` mengelola salt di dalam proses hashing; nilai `10` adalah cost factor yang digunakan contoh ini.

Contoh request:

```http
POST http://localhost:3000/auth/register
Content-Type: application/json
```

```json
{
  "name": "Budi",
  "email": "budi@example.com",
  "password": "password-ku"
}
```

Respons berisi data pengguna tanpa field `password`.

## 7. Login: bandingkan password dan terbitkan JWT

`AuthService.login()`:

1. Mencari pengguna berdasarkan email.
2. Membandingkan password dari request dengan hash tersimpan memakai `bcrypt.compare()`.
3. Mengembalikan error yang sama untuk email atau password salah (HTTP 401).
4. Jika cocok, menandatangani payload JWT berisi `sub` (ID pengguna) dan `email`.

Contoh request:

```http
POST http://localhost:3000/auth/login
Content-Type: application/json
```

```json
{
  "email": "budi@example.com",
  "password": "password-ku"
}
```

Contoh bentuk respons:

```json
{
  "access_token": "<token>"
}
```

Di `AuthModule`, token berlaku selama satu jam (`expiresIn: '1h'`). Payload JWT **ditandatangani, bukan dienkripsi**. Jangan masukkan password, secret, atau informasi sensitif ke dalam payload.

## 8. Guard dan JWT Strategy

`JwtStrategy` membaca token dari header `Authorization: Bearer <token>`, memeriksa signature dan expiration, lalu menghasilkan objek pengguna yang tersedia sebagai `request.user`.

`JwtAuthGuard` memakai Passport strategy bernama `jwt`. Pada controller, guard dipasang dengan:

```typescript
@UseGuards(JwtAuthGuard)
```

Controller juga memakai `@ApiBearerAuth()` agar endpoint terlindungi ditandai sebagai Bearer Auth di Swagger.

Di proyek saat ini:

- `POST`, `PATCH`, dan `DELETE` pada `/books` dan `/categories` dilindungi JWT.
- `GET` pada `/books` dan `/categories` masih dapat diakses tanpa token.
- `/auth/register` dan `/auth/login` tidak memerlukan token.

Guard ini hanya memeriksa apakah token valid. Ia belum menerapkan role, izin khusus, atau kepemilikan buku/kategori.

## 9. Coba API

Jalankan server:

```bash
npm run start:dev
```

Swagger tersedia di `http://localhost:3000/api`.

1. Kirim `POST /auth/register` untuk membuat akun.
2. Kirim `POST /auth/login`, lalu salin `access_token` dari respons.
3. Di Swagger, tekan **Authorize** dan tempel token. Swagger akan mengirimkannya sebagai Bearer token.
4. Coba `POST /books`, `PATCH /books/:id`, atau `DELETE /books/:id`.
5. Ulangi tanpa token untuk melihat bahwa endpoint tersebut ditolak.

Contoh header untuk Postman atau HTTP client:

```http
Authorization: Bearer <access_token>
```

Jika token tidak ada, rusak, secret tidak cocok, atau sudah kedaluwarsa, request ke endpoint yang dijaga akan ditolak (umumnya HTTP 401).

## 10. Checklist konsep

- [ ] Controller menghubungkan URL ke service.
- [ ] DTO memvalidasi body sebelum logika bisnis berjalan.
- [ ] Service memeriksa email duplikat sebelum register.
- [ ] Database hanya menyimpan hash password, bukan password asli.
- [ ] Login memakai `bcrypt.compare()`, bukan membandingkan teks secara langsung.
- [ ] Respons register tidak menyertakan password hash.
- [ ] Login mengembalikan access token JWT.
- [ ] Strategy memvalidasi token; guard memasangnya pada endpoint privat.
- [ ] Secret dibaca dari environment, tidak disimpan di source code.
- [ ] Memahami bahwa authentication dasar belum sama dengan authorization berbasis role.

## 11. Troubleshooting

| Gejala | Yang perlu diperiksa |
| --- | --- |
| Email sudah terdaftar | `email` unik di contract; service mengembalikan HTTP 409. |
| Login selalu 401 | Email/password, hash di database, `JWT_SECRET`, dan body JSON. |
| Endpoint privat mengembalikan 401 | Kirim `Authorization: Bearer <access_token>`; pastikan token belum kedaluwarsa dan secret sama. |
| `JWT_SECRET` tidak terbaca | Pastikan `.env` berisi variabel itu dan dimuat sebelum module auth dibuat; restart server. |
| Prisma tidak mengenali model `User` | Pastikan model ada di `contract.prisma`, lalu jalankan `npx prisma contract emit` dan sinkronkan database. |
| Validasi body gagal | Periksa DTO; `email` harus valid dan password harus memenuhi validator. |

## Langkah berikutnya

Tahap lanjutan setelah autentikasi dasar:

1. Buat endpoint `/auth/me` yang membaca `request.user`.
2. Buat decorator untuk mengakses pengguna saat ini.
3. Tambahkan authorization berbasis role/permission bila memang diperlukan.
4. Tambahkan rate limiting pada register dan login.
5. Rancang refresh token, logout, dan rotasi secret sesuai kebutuhan aplikasi.

Jangan menganggap JWT sebagai pengganti pengecekan izin. Setiap endpoint tetap perlu memeriksa apakah pengguna yang terautentikasi memang boleh melakukan operasi tersebut.
