/**
 * db.ts — Prisma + SQLite dengan JSON fallback.
 *
 * STRATEGY (kerja di mana saja: local, Vercel, dll):
 *   1. Coba Prisma/SQLite (db/custom.db) — real database, support read + write
 *   2. Kalau Prisma gagal (file not found, read-only FS, dll) → fallback
 *      ke local-data.ts yang baca data/backup-sqlite.json (read-only, tapi
 *      PASTI jalan di Vercel serverless)
 *
 * Vercel: db/custom.db di-commit ke repo → Prisma baca file (read-only OK
 * untuk SELECT). Kalau ada masalah path/permission → JSON fallback auto-jalan.
 */
import 'server-only'
import { PrismaClient } from '@prisma/client'
import {
  localFindMany,
  localFindFirst,
  localFindUnique,
  localCount,
  localAggregate,
} from '@/lib/local-data'

// ============================================================
// Prisma client (singleton)
// ============================================================
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

let _prisma: PrismaClient | null = null
let _prismaOk: boolean | null = null

function getPrisma(): PrismaClient | null {
  if (_prisma) return _prisma
  if (_prismaOk === false) return null // cached failure
  try {
    _prisma =
      globalForPrisma.prisma ??
      new PrismaClient({ log: ['error'] })
    if (process.env.NODE_ENV !== 'production') {
      globalForPrisma.prisma = _prisma
    }
    _prismaOk = true
    return _prisma
  } catch {
    _prismaOk = false
    return null
  }
}

/** Test if Prisma/SQLite is available (quick check). */
function prismaAvailable(): boolean {
  return getPrisma() !== null
}

// ============================================================
// Tags relation mapping (ArticleTag junction → tags array)
// ============================================================
type AnyOpts = Record<string, unknown>

function withTagRelation(opts: AnyOpts | undefined): AnyOpts | undefined {
  if (!opts) return opts
  const out: AnyOpts = { ...opts }
  if (out.include && typeof out.include === 'object') {
    const inc = out.include as AnyOpts
    if ('tags' in inc) {
      const tagVal = inc.tags
      inc.articleTags = { include: { tag: tagVal === true ? true : tagVal } }
      delete inc.tags
    }
  }
  if (out.select && typeof out.select === 'object') {
    const sel = out.select as AnyOpts
    if ('tags' in sel) {
      const tagVal = sel.tags
      sel.articleTags = { select: { tag: tagVal === true ? true : tagVal } }
      delete sel.tags
    }
  }
  return out
}

function flattenTags(row: unknown): unknown {
  if (!row || typeof row !== 'object') return row
  const r = row as Record<string, unknown>
  if (Array.isArray(r.articleTags)) {
    r.tags = (r.articleTags as Array<Record<string, unknown>>)
      .map((at) => at.tag)
      .filter(Boolean)
    delete r.articleTags
  }
  return r
}

function transformWriteData(data: Record<string, unknown>): Record<string, unknown> {
  if (!data || typeof data !== 'object') return data
  const out: Record<string, unknown> = { ...data }
  const tags = out.tags as Record<string, unknown> | undefined
  if (tags) {
    if (Array.isArray(tags.connect)) {
      out.articleTags = {
        create: (tags.connect as Array<Record<string, unknown>>).map((c) => ({
          tagId: c.id as string,
        })),
      }
    } else if (Array.isArray(tags.set)) {
      out.articleTags = {
        create: (tags.set as Array<Record<string, unknown>>).map((c) => ({
          tagId: c.id as string,
        })),
      }
    }
    delete out.tags
  }
  return out
}

// ============================================================
// Model wrapper — Prisma first, JSON fallback
// ============================================================
function makeModel(prismaModel: any, isArticle = false, table = '') {
  return {
    async findMany(opts: AnyOpts = {}) {
      // Try Prisma first
      if (prismaAvailable()) {
        try {
          const transformed = isArticle ? withTagRelation(opts) : opts
          const rows = await prismaModel.findMany(transformed)
          return isArticle ? rows.map((r: unknown) => flattenTags(r)) : rows
        } catch (err) {
          console.warn(`[db.${table}.findMany] Prisma error, fallback to JSON:`, err instanceof Error ? err.message : err)
        }
      }
      // Fallback to JSON (local-data.ts)
      return localFindMany(table, opts)
    },

    async findFirst(opts: AnyOpts = {}) {
      if (prismaAvailable()) {
        try {
          const transformed = isArticle ? withTagRelation(opts) : opts
          const row = await prismaModel.findFirst(transformed)
          return isArticle ? flattenTags(row) : row
        } catch (err) {
          console.warn(`[db.${table}.findFirst] Prisma error, fallback to JSON:`, err instanceof Error ? err.message : err)
        }
      }
      return localFindFirst(table, opts)
    },

    async findUnique(opts: AnyOpts) {
      if (prismaAvailable()) {
        try {
          const transformed = isArticle ? withTagRelation(opts) : opts
          const row = await prismaModel.findUnique(transformed)
          return isArticle ? flattenTags(row) : row
        } catch (err) {
          console.warn(`[db.${table}.findUnique] Prisma error, fallback to JSON:`, err instanceof Error ? err.message : err)
        }
      }
      return localFindUnique(table, opts as Parameters<typeof localFindUnique>[1])
    },

    async create(opts: { data: Record<string, unknown> }) {
      if (!prismaAvailable()) throw new Error(`[db.${table}.create] No database available (Prisma not initialized). Set up SQLite or Turso.`)
      const data = isArticle ? transformWriteData(opts.data) : opts.data
      return prismaModel.create({ data })
    },

    async update(opts: { where: Record<string, unknown>; data: Record<string, unknown> }) {
      if (!prismaAvailable()) throw new Error(`[db.${table}.update] No database available.`)
      const data = isArticle ? transformWriteData(opts.data) : opts.data
      return prismaModel.update({ where: opts.where, data })
    },

    async upsert(opts: {
      where: Record<string, unknown>
      create: Record<string, unknown>
      update?: Record<string, unknown>
    }) {
      // Try Prisma upsert; if fails, return JSON fallback (read-only upsert = find)
      if (prismaAvailable()) {
        try {
          const create = isArticle ? transformWriteData(opts.create) : opts.create
          const update = isArticle ? transformWriteData(opts.update || {}) : opts.update || {}
          return await prismaModel.upsert({ where: opts.where, create, update })
        } catch {
          // fall through to JSON
        }
      }
      // JSON fallback: treat upsert as findUnique (read-only)
      return localFindUnique(table, { where: opts.where as Parameters<typeof localFindUnique>[1]['where'] })
    },

    async delete(opts: { where: Record<string, unknown> }) {
      if (!prismaAvailable()) throw new Error(`[db.${table}.delete] No database available.`)
      return prismaModel.delete(opts)
    },

    async deleteMany(opts: { where: Record<string, unknown> }) {
      if (!prismaAvailable()) return { count: 0 }
      return prismaModel.deleteMany(opts)
    },

    async updateMany(opts: { where: Record<string, unknown>; data: Record<string, unknown> }) {
      if (!prismaAvailable()) return { count: 0 }
      return prismaModel.updateMany(opts)
    },

    async count(opts: { where?: Record<string, unknown> } = {}) {
      if (prismaAvailable()) {
        try {
          return await prismaModel.count(opts)
        } catch {
          // fallback
        }
      }
      return localCount(table, opts as Parameters<typeof localCount>[1])
    },

    async aggregate(opts: Record<string, unknown>) {
      if (prismaAvailable()) {
        try {
          return await prismaModel.aggregate(opts)
        } catch {
          // fallback
        }
      }
      return localAggregate(table, opts as Parameters<typeof localAggregate>[1])
    },

    raw() {
      return prismaModel
    },
  }
}

// ============================================================
// db — Prisma (primary) + JSON (fallback)
// ============================================================
export const db = {
  article: makeModel(getPrisma()?.article, true, 'articles'),
  category: makeModel(getPrisma()?.category, false, 'categories'),
  tag: makeModel(getPrisma()?.tag, false, 'tags'),
  faq: makeModel(getPrisma()?.faq, false, 'faqs'),
  comment: makeModel(getPrisma()?.comment, false, 'comments'),
  subscriber: makeModel(getPrisma()?.subscriber, false, 'subscribers'),
  siteSetting: makeModel(getPrisma()?.siteSetting, false, 'site_settings'),
  product: makeModel(getPrisma()?.product, false, 'products'),
  articleTag: makeModel(getPrisma()?.articleTag, false, '_ArticleTags'),
  _articleTags: makeModel(getPrisma()?.articleTag, false, '_ArticleTags'),
}

// Re-export prisma for portal.ts (incrementArticleView)
export const prisma = getPrisma()

// ============================================================
// Helpers
// ============================================================
export async function connectArticleTags(articleId: string, tagIds: string[]): Promise<void> {
  if (!prisma) return
  if (!tagIds.length) return
  await prisma.articleTag.createMany({
    data: tagIds.map((tagId) => ({ articleId, tagId })),
    skipDuplicates: true,
  })
}

export async function syncArticleTags(articleId: string, tagIds: string[]): Promise<void> {
  if (!prisma) return
  await prisma.articleTag.deleteMany({ where: { articleId } })
  if (tagIds.length) {
    await prisma.articleTag.createMany({
      data: tagIds.map((tagId) => ({ articleId, tagId })),
    })
  }
}

export async function getArticleTagIds(articleId: string): Promise<string[]> {
  if (!prisma) return []
  const rows = await prisma.articleTag.findMany({
    where: { articleId },
    select: { tagId: true },
  })
  return rows.map((r) => r.tagId)
}
