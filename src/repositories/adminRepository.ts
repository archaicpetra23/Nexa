import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

const userInclude = {
  role: true,
  unit: true,
} as const

export const adminRepository = {
  async listUsers(params: { search: string; role: string; page: number; limit: number }) {
    const where: Prisma.UserWhereInput = {
      deleted_at: null,
      ...(params.role ? { role: { nama_role: params.role } } : {}),
      ...(params.search
        ? {
            OR: [
              { nama: { contains: params.search, mode: 'insensitive' } },
              { username: { contains: params.search, mode: 'insensitive' } },
              { profesi: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    }

    const [items, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        include: userInclude,
        orderBy: { nama: 'asc' },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.user.count({ where }),
    ])

    return { items, total }
  },

  findUserById(id: number) {
    return prisma.user.findFirst({
      where: { id_user: id, deleted_at: null },
      include: userInclude,
    })
  },

  findUserByUsername(username: string) {
    return prisma.user.findFirst({ where: { username } })
  },

  findUserByIdIncludingDeleted(id: number) {
    return prisma.user.findUnique({ where: { id_user: id }, include: userInclude })
  },

  findUserByNoStr(noStr: string) {
    return prisma.user.findFirst({ where: { no_str: noStr, deleted_at: null } })
  },

  createUser(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data, include: userInclude })
  },

  updateUser(id: number, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id_user: id }, data, include: userInclude })
  },

  softDeleteUser(id: number) {
    return prisma.user.update({
      where: { id_user: id },
      data: { deleted_at: new Date() },
    })
  },

  listRoles() {
    return prisma.role.findMany({ orderBy: { id_role: 'asc' } })
  },

  findRoleById(id: number) {
    return prisma.role.findUnique({ where: { id_role: id } })
  },

  createRole(nama: string) {
    return prisma.role.create({ data: { nama_role: nama } })
  },

  deleteRole(id: number) {
    return prisma.role.delete({ where: { id_role: id } })
  },

  countUsersByRole(id: number) {
    return prisma.user.count({ where: { id_role: id, deleted_at: null } })
  },

  listUnits() {
    return prisma.unit.findMany({ orderBy: { id_unit: 'asc' } })
  },

  findUnitById(id: number) {
    return prisma.unit.findUnique({ where: { id_unit: id } })
  },

  createUnit(nama: string) {
    return prisma.unit.create({ data: { nama_unit: nama } })
  },

  updateUnit(id: number, nama: string) {
    return prisma.unit.update({ where: { id_unit: id }, data: { nama_unit: nama } })
  },

  deleteUnit(id: number) {
    return prisma.unit.delete({ where: { id_unit: id } })
  },

  countUsersByUnit(id: number) {
    return prisma.user.count({ where: { id_unit: id, deleted_at: null } })
  },

  async listAuditLogs(page: number, limit: number) {
    const [items, total] = await prisma.$transaction([
      prisma.logAktivitas.findMany({
        include: { user: { select: { id_user: true, nama: true, username: true } } },
        orderBy: { waktu: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.logAktivitas.count(),
    ])

    return { items, total }
  },

  async countClaimsByStatus() {
    return prisma.klaim.groupBy({
      by: ['status_klaim'],
      where: { deleted_at: null },
      _count: { _all: true },
    })
  },
}
