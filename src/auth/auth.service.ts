import {  ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';

@Injectable()
export class AuthService {
    constructor(
        private readonly jwtService: JwtService,
        private readonly prismaService: PrismaService
    ) {}

    async register(registerDto: RegisterDto) {
        const existingUser = await this.prismaService.client.orm.public.User.first({
            email: registerDto.email
        });
        if (existingUser) {
            throw new ConflictException('Email sudah digunakan');
        }

        const hashedPassword = await bcrypt.hash(registerDto.password, 10);

        const user = await this.prismaService.client.orm.public.User.create({
            name: registerDto.name,
            email: registerDto.email,
            password: hashedPassword
        });

        const { password, ...result } = user;
        return result;
    }

    async login(loginDto: LoginDto) {
        const user = await this.prismaService.client.orm.public.User.first({
            email: loginDto.email
        });
        if (!user) {
            throw new UnauthorizedException('Email atau password salah');
        }

        const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Email atau password salah');
        }

        const payload = { sub: user.id, email: user.email };
        return {
            access_token: this.jwtService.sign(payload),
        }
    }
}
