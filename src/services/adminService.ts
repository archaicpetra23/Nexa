import bcrypt from 'bcryptjs'
import { recordAuditLog } from '@/lib/audit'
import { PASSWORD_HASH_ROUNDS } from '@/lib/constants'
import { toUserResponse } from '@/lib/dto'
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/lib/errors'
import { toPaginated } from '@/lib/pagination'
import { prisma } from '@/lib/prisma'
import { canManageUsers } from '@/lib/permissions'
import { adminRepository } from '@/repositories/adminRepository'
import { USER_ROLES } from '@/types'
import type { AuthUser } from '@/types/auth'
import type {
  AdminUserCreateInput,
  AdminUserUpdateInput,
} from '@/validators/admin'

type AdminUserRow = {
  id_user: number
  nama: string
  username: string
  profesi: string
  spesialisasi: string | null
  no_str: string | null
  id_unit: number
  id_role: number
  created_at: Date
  role: { nama_role: string }
  unit: { nama_unit: string }
}

function assertAdmin(actor: AuthUser) {
  if (!canManageUsers(actor)) {
    throw new ForbiddenError('Hanya Administrator TI yang dapat mengakses manajemen sistem')
  }
}

export const adminService = {
  async listUsers(
    actor: AuthUser,
    params: { search: string; role: string; page: number; limit: number },
  ) {
    assertAdmin(actor)
    const { items, total } = await adminRepository.listUsers(params)
    return toPaginated(
      items.map((user: AdminUserRow) => ({
        ...toUserResponse(user),
        profesi: user.profesi,
        spesialisasi: user.spesialisasi,
        no_str: user.no_str,
        id_role: user.id_role,
        id_unit: user.id_unit,
        created_at: user.created_at.toISOString(),
      })),
      total,
      params.page,
      params.limit,
    )
  },

  async listRoles(actor: AuthUser) {
    assertAdmin(actor)
    return adminRepository.listRoles()
  },

  async listUnits(actor: AuthUser) {
    assertAdmin(actor)
    return adminRepository.listUnits()
  },

  async createUser(actor: AuthUser, input: AdminUserCreateInput) {
    assertAdmin(actor)

    const [existingUsername, role, unit] = await Promise.all([
      adminRepository.findUserByUsername(input.username),
      adminRepository.findRoleById(input.id_role),
      adminRepository.findUnitById(input.id_unit),
    ])

    if (existingUsername) throw new ConflictError('Username sudah digunakan oleh akun lain')
    if (!role) throw new ValidationError('Role yang dipilih tidak valid')
    if (!unit) throw new ValidationError('Unit kerja yang dipilih tidak valid')

    if (input.no_str) {
      const existingStr = await adminRepository.findUserByNoStr(input.no_str)
      if (existingStr) throw new ConflictError('Nomor STR sudah terdaftar pada akun lain')
    }

    const passwordHash = await bcrypt.hash(input.password, PASSWORD_HASH_ROUNDS)

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          nama: input.nama,
          username: input.username,
          password_hash: passwordHash,
          profesi: input.profesi,
          spesialisasi: input.spesialisasi || null,
          no_str: input.no_str || null,
          id_role: input.id_role,
          id_unit: input.id_unit,
        },
        include: { role: true, unit: true },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'users',
        action: 'INSERT',
        recordId: user.id_user,
      })

      return user
    })

    return toUserResponse(created)
  },

  async updateUser(actor: AuthUser, id: number, input: AdminUserUpdateInput) {
    assertAdmin(actor)

    const existing = await adminRepository.findUserById(id)
    if (!existing) throw new NotFoundError('Pengguna tidak ditemukan')

    if (input.id_role) {
      const role = await adminRepository.findRoleById(input.id_role)
      if (!role) throw new ValidationError('Role yang dipilih tidak valid')

      if (
        existing.role.nama_role === USER_ROLES.ADMIN_TI &&
        input.id_role !== existing.id_role &&
        (await adminRepository.countUsersByRole(existing.id_role)) <= 1
      ) {
        throw new ConflictError('Tidak dapat memindahkan role Administrator TI terakhir')
      }
    }

    if (input.id_unit) {
      const unit = await adminRepository.findUnitById(input.id_unit)
      if (!unit) throw new ValidationError('Unit kerja yang dipilih tidak valid')
    }

    if (input.no_str) {
      const existingStr = await adminRepository.findUserByNoStr(input.no_str)
      if (existingStr && existingStr.id_user !== id) {
        throw new ConflictError('Nomor STR sudah terdaftar pada akun lain')
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id_user: id },
        data: {
          ...(input.nama !== undefined ? { nama: input.nama } : {}),
          ...(input.profesi !== undefined ? { profesi: input.profesi } : {}),
          ...(input.spesialisasi !== undefined ? { spesialisasi: input.spesialisasi || null } : {}),
          ...(input.no_str !== undefined ? { no_str: input.no_str || null } : {}),
          ...(input.id_role !== undefined ? { id_role: input.id_role } : {}),
          ...(input.id_unit !== undefined ? { id_unit: input.id_unit } : {}),
        },
        include: { role: true, unit: true },
      })

      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'users',
        action: 'UPDATE',
        recordId: id,
      })

      return user
    })

    return toUserResponse(updated)
  },

  async resetPassword(actor: AuthUser, id: number, password: string) {
    assertAdmin(actor)

    const existing = await adminRepository.findUserById(id)
    if (!existing) throw new NotFoundError('Pengguna tidak ditemukan')

    const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS)

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id_user: id }, data: { password_hash: passwordHash } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'users',
        action: 'UPDATE',
        recordId: id,
      })
    })

    return { id_user: id }
  },

  async softDeleteUser(actor: AuthUser, id: number) {
    assertAdmin(actor)

    if (actor.id_user === id) {
      throw new ConflictError('Anda tidak dapat menghapus akun yang sedang digunakan')
    }

    const existing = await adminRepository.findUserById(id)
    if (!existing) throw new NotFoundError('Pengguna tidak ditemukan')

    if (
      existing.role.nama_role === USER_ROLES.ADMIN_TI &&
      (await adminRepository.countUsersByRole(existing.id_role)) <= 1
    ) {
      throw new ConflictError('Tidak dapat menghapus Administrator TI terakhir')
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id_user: id }, data: { deleted_at: new Date() } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'users',
        action: 'DELETE',
        recordId: id,
      })
    })

    return { id_user: id }
  },

  async createUnit(actor: AuthUser, nama: string) {
    assertAdmin(actor)
    const units = await adminRepository.listUnits()
    if (units.some((unit) => unit.nama_unit.toLowerCase() === nama.toLowerCase())) {
      throw new ConflictError('Nama unit sudah terdaftar')
    }

    const created = await prisma.$transaction(async (tx) => {
      const unit = await tx.unit.create({ data: { nama_unit: nama } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'units',
        action: 'INSERT',
        recordId: unit.id_unit,
      })
      return unit
    })

    return created
  },

  async updateUnit(actor: AuthUser, id: number, nama: string) {
    assertAdmin(actor)
    const existing = await adminRepository.findUnitById(id)
    if (!existing) throw new NotFoundError('Unit tidak ditemukan')

    const updated = await prisma.$transaction(async (tx) => {
      const unit = await tx.unit.update({ where: { id_unit: id }, data: { nama_unit: nama } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'units',
        action: 'UPDATE',
        recordId: id,
      })
      return unit
    })

    return updated
  },

  async deleteUnit(actor: AuthUser, id: number) {
    assertAdmin(actor)
    const existing = await adminRepository.findUnitById(id)
    if (!existing) throw new NotFoundError('Unit tidak ditemukan')

    if ((await adminRepository.countUsersByUnit(id)) > 0) {
      throw new ConflictError('Unit masih digunakan oleh pengguna aktif dan tidak dapat dihapus')
    }

    await prisma.$transaction(async (tx) => {
      await tx.unit.delete({ where: { id_unit: id } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'units',
        action: 'DELETE',
        recordId: id,
      })
    })

    return { id_unit: id }
  },

  async createRole(actor: AuthUser, nama: string) {
    assertAdmin(actor)
    const roles = await adminRepository.listRoles()
    if (roles.some((role) => role.nama_role === nama)) {
      throw new ConflictError('Role sudah terdaftar')
    }

    const created = await prisma.$transaction(async (tx) => {
      const role = await tx.role.create({ data: { nama_role: nama } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'roles',
        action: 'INSERT',
        recordId: role.id_role,
      })
      return role
    })

    return created
  },

  async deleteRole(actor: AuthUser, id: number) {
    assertAdmin(actor)
    const existing = await adminRepository.findRoleById(id)
    if (!existing) throw new NotFoundError('Role tidak ditemukan')

    if (existing.nama_role === USER_ROLES.ADMIN_TI) {
      throw new ConflictError('Role Administrator TI tidak dapat dihapus')
    }

    if ((await adminRepository.countUsersByRole(id)) > 0) {
      throw new ConflictError('Role masih digunakan oleh pengguna aktif dan tidak dapat dihapus')
    }

    await prisma.$transaction(async (tx) => {
      await tx.role.delete({ where: { id_role: id } })
      await recordAuditLog(tx, {
        userId: actor.id_user,
        table: 'roles',
        action: 'DELETE',
        recordId: id,
      })
    })

    return { id_role: id }
  },

  async listAuditLogs(actor: AuthUser, page: number, limit: number) {
    assertAdmin(actor)
    const { items, total } = await adminRepository.listAuditLogs(page, limit)
    return toPaginated(
      items.map((row) => ({
        id_log: row.id_log,
        waktu: row.waktu.toISOString(),
        user: row.user ? { id_user: row.user.id_user, nama: row.user.nama, username: row.user.username } : null,
        tabel_terdampak: row.tabel_terdampak,
        aktivitas: row.aktivitas,
        data_id: row.data_id,
      })),
      total,
      page,
      limit,
    )
  },
}
