/**
 * db.ts — Prisma client wrapper untuk SQLite database.
 *
 * MIGRASI DARI SUPABASE KE SQLITE:
 *   Sebelumnya: Prisma-compatible adapter yang pakai Supabase Postgres.
 *   Sekarang:   Prisma client langsung, baca dari SQLite (db/custom.db).
 *
 * Database:
 *   Local dev:  SQLite file (db/custom.db) — DATABASE_URL=file:...
 *   Vercel:     Turso (libSQL) — DATABASE_URL=libsql://... + adapter
 *
 * Fitur:
 *   - Prisma-like API: findMany, findFirst, findUnique, create, update,
 *     delete, upsert, count, aggregate, updateMany, deleteMany.
 *   - Tags relation mapping: app code pakai `include: { tags: true }` /
 *     `select: { tags: {...} }` — wrapper translate ke ArticleTag
 *     junction (karena SQLite tidak support implicit m-n).
 *   - Write support: create/update dengan `data.tags.connect` →
 *     `data.articleTags.create`.
 */
import 'server-only'
import { PrismaClient } from '@prisma/client'

// ============================================================
// Prisma client singleton (avoid connection pool exhaustion in dev)
// ============================================================
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// ============================================================
// Tags relation mapping (ArticleTag junction → tags array)
// ============================================================
// App code uses:  include: { tags: true }  or  select: { tags: { select: {...} } }
// Prisma schema has explicit ArticleTag junction (no implicit m-n for SQLite).
// We rewrite `tags` → `articleTags: { include: { tag: ... } }` in the query,
// then flatten `articleTags[].tag` → `tags[]` in the response.

type AnyOpts = Record<string, unknown>

/** Transform query options: rewrite `tags` relation to `articleTags` junction. */
function withTagRelation(opts: AnyOpts | undefined): AnyOpts | undefined {
  if (!opts) return opts
  const out: AnyOpts = { ...opts }

  // Handle include.tags
  if (out.include && typeof out.include === 'object') {
    const inc = out.include as AnyOpts
    if ('tags' in inc) {
      const tagVal = inc.tags
      const tagOpts = tagVal === true ? true : tagVal
      inc.articleTags = { include: { tag: tagOpts === true ? true : tagOpts } }
      delete inc.tags
    }
  }

  // Handle select.tags (nested select for tags relation)
  if (out.select && typeof out.select === 'object') {
    const sel = out.select as AnyOpts
    if ('tags' in sel) {
      const tagVal = sel.tags
      const tagOpts = tagVal === true ? true : tagVal
      // select tags → select articleTags with nested select on tag
      sel.articleTags = {
        select: { tag: tagOpts === true ? true : tagOpts },
      }
      delete sel.tags
    }
  }

  return out
}

/** Transform response: flatten `articleTags[].tag` → `tags[]`. */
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

/** Transform create/update data: `data.tags.connect` → `data.articleTags.create`. */
function transformWriteData(data: Record<string, unknown>): Record<string, unknown> {
  if (!data || typeof data !== 'object') return data
  const out: Record<string, unknown> = { ...data }

  // Handle data.tags.connect (Prisma m-n connect syntax)
  const tags = out.tags as Record<string, unknown> | undefined
  if (tags) {
    if (Array.isArray(tags.connect)) {
      // tags.connect: [{ id: 'tag1' }, { id: 'tag2' }] → articleTags.create: [{ tagId: 'tag1' }, ...]
      out.articleTags = {
        create: (tags.connect as Array<Record<string, unknown>>).map((c) => ({
          tagId: c.id as string,
        })),
      }
    } else if (Array.isArray(tags.set)) {
      // tags.set replaces all tags → articleTags.create (caller should delete existing first)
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
// Model wrapper — delegates to Prisma, handles tags relation
// ============================================================
function makeModel(prismaModel: any, isArticle = false) {
  return {
    async findMany(opts: AnyOpts = {}) {
      const transformed = isArticle ? withTagRelation(opts) : opts
      const rows = await prismaModel.findMany(transformed)
      return isArticle ? rows.map((r: unknown) => flattenTags(r)) : rows
    },

    async findFirst(opts: AnyOpts = {}) {
      const transformed = isArticle ? withTagRelation(opts) : opts
      const row = await prismaModel.findFirst(transformed)
      return isArticle ? flattenTags(row) : row
    },

    async findUnique(opts: AnyOpts) {
      const transformed = isArticle ? withTagRelation(opts) : opts
      const row = await prismaModel.findUnique(transformed)
      return isArticle ? flattenTags(row) : row
    },

    async create(opts: { data: Record<string, unknown> }) {
      const data = isArticle ? transformWriteData(opts.data) : opts.data
      return prismaModel.create({ data })
    },

    async update(opts: { where: Record<string, unknown>; data: Record<string, unknown> }) {
      const data = isArticle ? transformWriteData(opts.data) : opts.data
      return prismaModel.update({ where: opts.where, data })
    },

    async upsert(opts: {
      where: Record<string, unknown>
      create: Record<string, unknown>
      update?: Record<string, unknown>
    }) {
      const create = isArticle ? transformWriteData(opts.create) : opts.create
      const update = isArticle ? transformWriteData(opts.update || {}) : opts.update || {}
      return prismaModel.upsert({ where: opts.where, create, update })
    },

    async delete(opts: { where: Record<string, unknown> }) {
      return prismaModel.delete(opts)
    },

    async deleteMany(opts: { where: Record<string, unknown> }) {
      return prismaModel.deleteMany(opts)
    },

    async updateMany(opts: { where: Record<string, unknown>; data: Record<string, unknown> }) {
      return prismaModel.updateMany(opts)
    },

    async count(opts: { where?: Record<string, unknown> } = {}) {
      return prismaModel.count(opts)
    },

    async aggregate(opts: Record<string, unknown>) {
      return prismaModel.aggregate(opts)
    },

    /** Direct Prisma access for complex queries. */
    raw() {
      return prismaModel
    },
  }
}

// ============================================================
// db — Prisma-backed client (SQLite)
// ============================================================
export const db = {
  article: makeModel(prisma.article, true), // isArticle=true → tags relation handling
  category: makeModel(prisma.category),
  tag: makeModel(prisma.tag),
  faq: makeModel(prisma.faq),
  comment: makeModel(prisma.comment),
  subscriber: makeModel(prisma.subscriber),
  siteSetting: makeModel(prisma.siteSetting),
  product: makeModel(prisma.product),
  articleTag: makeModel(prisma.articleTag),
  _articleTags: makeModel(prisma.articleTag),
}

// ============================================================
// Helper functions (for admin article create/update with tags)
// ============================================================

/** Connect tags to an article (add junction rows). */
export async function connectArticleTags(articleId: string, tagIds: string[]): Promise<void> {
  if (!tagIds.length) return
  await prisma.articleTag.createMany({
    data: tagIds.map((tagId) => ({ articleId, tagId })),
    skipDuplicates: true,
  })
}

/** Sync tags for an article (replace all). */
export async function syncArticleTags(articleId: string, tagIds: string[]): Promise<void> {
  // Delete existing junction rows
  await prisma.articleTag.deleteMany({ where: { articleId } })
  // Insert new ones
  if (tagIds.length) {
    await prisma.articleTag.createMany({
      data: tagIds.map((tagId) => ({ articleId, tagId })),
    })
  }
}

/** Get tag IDs for an article. */
export async function getArticleTagIds(articleId: string): Promise<string[]> {
  const rows = await prisma.articleTag.findMany({
    where: { articleId },
    select: { tagId: true },
  })
  return rows.map((r) => r.tagId)
}
