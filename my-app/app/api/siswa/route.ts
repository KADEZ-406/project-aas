import { NextRequest, NextResponse } from 'next/server';
import { getAllSiswa, searchUsers, createUser, usernameExists, emailExists, nisnExists } from '@/lib/db';
import type { User, ApiResponse, UserCreate } from '@/lib/types/database';
import bcrypt from 'bcryptjs';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const kelas = searchParams.get('kelas');
    const jurusan = searchParams.get('jurusan');
    const search = searchParams.get('search');

    let siswa: User[];

    if (search) {
      siswa = await searchUsers(search, 'siswa');
    } else {
      siswa = await getAllSiswa(kelas || undefined, jurusan || undefined);
    }

    return NextResponse.json<ApiResponse<User[]>>({
      success: true,
      data: siswa,
    });
  } catch (error: any) {
    console.error('Get siswa error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Gagal mengambil data siswa', error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      username, 
      password, 
      email, 
      nisn, 
      nama_lengkap, 
      jenis_kelamin, 
      tanggal_lahir, 
      alamat, 
      no_telepon, 
      kelas, 
      jurusan, 
      tahun_masuk,
      current_user_id,
      current_user_role
    } = body;

    if (!current_user_id || !current_user_role) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Autentikasi diperlukan' },
        { status: 401 }
      );
    }

    if (current_user_role !== 'admin') {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Hanya admin yang dapat menambahkan siswa' },
        { status: 403 }
      );
    }

    if (!username || !password || !nama_lengkap) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Username, password, dan nama lengkap harus diisi' },
        { status: 400 }
      );
    }

    if (await usernameExists(username)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Username sudah digunakan' },
        { status: 400 }
      );
    }

    if (email && await emailExists(email)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Email sudah digunakan' },
        { status: 400 }
      );
    }

    if (nisn && await nisnExists(nisn)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'NISN sudah digunakan' },
        { status: 400 }
      );
    }

    const password_hash = await bcrypt.hash(password, 10);

    const userData: UserCreate = {
      username,
      password_hash,
      email: email || null,
      role: 'siswa',
      nisn: nisn || null,
      nama_lengkap,
      jenis_kelamin: jenis_kelamin || null,
      tanggal_lahir: tanggal_lahir || null,
      alamat: alamat || null,
      no_telepon: no_telepon || null,
      kelas: kelas || null,
      jurusan: jurusan || null,
      tahun_masuk: tahun_masuk ? parseInt(tahun_masuk) : null,
      is_active: true,
    };

    const userId = await createUser(userData);

    return NextResponse.json<ApiResponse<{ id: number }>>({
      success: true,
      message: 'Siswa berhasil ditambahkan',
      data: { id: userId },
    });
  } catch (error: any) {
    console.error('Create siswa error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Gagal menambahkan siswa', error: error.message },
      { status: 500 }
    );
  }
}

