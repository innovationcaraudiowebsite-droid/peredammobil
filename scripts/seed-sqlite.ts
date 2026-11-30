/**
 * seed-sqlite.ts — Import data dari data/backup-sqlite.json ke SQLite.
 *
 * Usage:
 *   bun run db:push     # create tables dari Prisma schema
 *   bun run seed:sqlite # jalankan script ini
 *
 * Script ini:
 *  1. Read backup-sqlite.json (40 articles, 4 categories, 27 tags, dll)
 *  2. Upsert semua record ke SQLite via Prisma client
 *  3. Handle date conversion (ISO string → Date)
 *  4. Handle ArticleTag junction (m-n relations)
 *
 * Idempotent: pakai upsert, jadi aman di-run berulang.
 */
import { PrismaClient } from '@prisma/client'
import fs from 'node:fs'

const prisma = new PrismaClient()
const backupPath = 'data/backup-sqlite.json'

function toDate(v: unknown): Date | null {
  if (!v || typeof v !== 'string') return null
  const d = new Date(v)
  return isNaN(d.getTime()) ? null : d
}

async function main() {
  console.log('=== reading backup ===')
  const data = JSON.parse(fs.readFileSync(backupPath, 'utf-8'))
  console.log('  categories:', data.categories?.length || 0)
  console.log('  tags:', data.tags?.length || 0)
  console.log('  articles:', data.articles?.length || 0)
  console.log('  articleTags:', data.articleTags?.length || 0)
  console.log('  faqs:', data.faqs?.length || 0)
  console.log('  subscribers:', data.subscribers?.length || 0)
  console.log('  comments:', data.comments?.length || 0)
  console.log('  siteSettings:', data.siteSettings?.length || 0)
  console.log('  products:', data.products?.length || 0)

  // --- Categories ---
  console.log('\n=== seeding categories ===')
  for (const c of (data.categories || [])) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: {
        name: c.name,
        slug: c.slug,
        description: c.description,
        color: c.color,
        order: c.order ?? 0,
        createdAt: toDate(c.createdAt) ?? new Date(),
        updatedAt: toDate(c.updatedAt) ?? new Date(),
      },
      create: {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        color: c.color,
        order: c.order ?? 0,
        createdAt: toDate(c.createdAt) ?? new Date(),
        updatedAt: toDate(c.updatedAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ categories done')

  // --- Tags ---
  console.log('\n=== seeding tags ===')
  for (const t of (data.tags || [])) {
    await prisma.tag.upsert({
      where: { id: t.id },
      update: {
        name: t.name,
        slug: t.slug,
        createdAt: toDate(t.createdAt) ?? new Date(),
      },
      create: {
        id: t.id,
        name: t.name,
        slug: t.slug,
        createdAt: toDate(t.createdAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ tags done')

  // --- Articles ---
  console.log('\n=== seeding articles ===')
  for (const a of (data.articles || [])) {
    await prisma.article.upsert({
      where: { id: a.id },
      update: {
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        content: a.content,
        contentMarkdown: a.contentMarkdown,
        featuredImageUrl: a.featuredImageUrl,
        featuredImageAlt: a.featuredImageAlt,
        categoryId: a.categoryId,
        authorName: a.authorName,
        authorId: a.authorId,
        status: a.status || 'DRAFT',
        isFeatured: a.isFeatured ?? false,
        isBreaking: a.isBreaking ?? false,
        metaTitle: a.metaTitle,
        metaDescription: a.metaDescription,
        metaKeywords: a.metaKeywords,
        ogImageUrl: a.ogImageUrl,
        targetKeyword: a.targetKeyword,
        readingTimeMinutes: a.readingTimeMinutes ?? 1,
        wordCount: a.wordCount ?? 0,
        viewCount: a.viewCount ?? 0,
        shareCount: a.shareCount ?? 0,
        publishedAt: toDate(a.publishedAt),
        createdAt: toDate(a.createdAt) ?? new Date(),
        updatedAt: toDate(a.updatedAt) ?? new Date(),
      },
      create: {
        id: a.id,
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        content: a.content,
        contentMarkdown: a.contentMarkdown,
        featuredImageUrl: a.featuredImageUrl,
        featuredImageAlt: a.featuredImageAlt,
        categoryId: a.categoryId,
        authorName: a.authorName,
        authorId: a.authorId,
        status: a.status || 'DRAFT',
        isFeatured: a.isFeatured ?? false,
        isBreaking: a.isBreaking ?? false,
        metaTitle: a.metaTitle,
        metaDescription: a.metaDescription,
        metaKeywords: a.metaKeywords,
        ogImageUrl: a.ogImageUrl,
        targetKeyword: a.targetKeyword,
        readingTimeMinutes: a.readingTimeMinutes ?? 1,
        wordCount: a.wordCount ?? 0,
        viewCount: a.viewCount ?? 0,
        shareCount: a.shareCount ?? 0,
        publishedAt: toDate(a.publishedAt),
        createdAt: toDate(a.createdAt) ?? new Date(),
        updatedAt: toDate(a.updatedAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ articles done')

  // --- ArticleTag junction ---
  console.log('\n=== seeding articleTags (junction) ===')
  for (const at of (data.articleTags || [])) {
    try {
      await prisma.articleTag.upsert({
        where: { articleId_tagId: { articleId: at.articleId, tagId: at.tagId } },
        update: {},
        create: { articleId: at.articleId, tagId: at.tagId },
      })
    } catch {
      // skip if article or tag doesn't exist
    }
  }
  console.log('  ✓ articleTags done')

  // --- Products ---
  console.log('\n=== seeding products ===')
  for (const p of (data.products || [])) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        description: p.description,
        price: p.price,
        category: p.category || 'Paket Layanan',
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        waNumber: p.waNumber || '6282211222399',
        sortOrder: p.sortOrder ?? 0,
        isActive: p.isActive ?? true,
        createdAt: toDate(p.createdAt) ?? new Date(),
        updatedAt: toDate(p.updatedAt) ?? new Date(),
      },
      create: {
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        category: p.category || 'Paket Layanan',
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        waNumber: p.waNumber || '6282211222399',
        sortOrder: p.sortOrder ?? 0,
        isActive: p.isActive ?? true,
        createdAt: toDate(p.createdAt) ?? new Date(),
        updatedAt: toDate(p.updatedAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ products done')

  // --- FAQs ---
  console.log('\n=== seeding faqs ===')
  for (const f of (data.faqs || [])) {
    await prisma.faq.upsert({
      where: { id: f.id },
      update: {
        question: f.question,
        answer: f.answer,
        order: f.order ?? 0,
        isPublished: f.isPublished ?? true,
        createdAt: toDate(f.createdAt) ?? new Date(),
        updatedAt: toDate(f.updatedAt) ?? new Date(),
      },
      create: {
        id: f.id,
        question: f.question,
        answer: f.answer,
        order: f.order ?? 0,
        isPublished: f.isPublished ?? true,
        createdAt: toDate(f.createdAt) ?? new Date(),
        updatedAt: toDate(f.updatedAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ faqs done')

  // --- Subscribers ---
  console.log('\n=== seeding subscribers ===')
  for (const s of (data.subscribers || [])) {
    await prisma.subscriber.upsert({
      where: { id: s.id },
      update: {
        email: s.email,
        status: s.status || 'ACTIVE',
        source: s.source,
        subscribedAt: toDate(s.subscribedAt) ?? new Date(),
        unsubscribedAt: toDate(s.unsubscribedAt),
      },
      create: {
        id: s.id,
        email: s.email,
        status: s.status || 'ACTIVE',
        source: s.source,
        subscribedAt: toDate(s.subscribedAt) ?? new Date(),
        unsubscribedAt: toDate(s.unsubscribedAt),
      },
    })
  }
  console.log('  ✓ subscribers done')

  // --- Comments ---
  console.log('\n=== seeding comments ===')
  for (const c of (data.comments || [])) {
    await prisma.comment.upsert({
      where: { id: c.id },
      update: {
        articleId: c.articleId,
        authorName: c.authorName,
        authorEmail: c.authorEmail,
        content: c.content,
        status: c.status || 'PENDING',
        parentId: c.parentId,
        ipAddress: c.ipAddress,
        createdAt: toDate(c.createdAt) ?? new Date(),
      },
      create: {
        id: c.id,
        articleId: c.articleId,
        authorName: c.authorName,
        authorEmail: c.authorEmail,
        content: c.content,
        status: c.status || 'PENDING',
        parentId: c.parentId,
        ipAddress: c.ipAddress,
        createdAt: toDate(c.createdAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ comments done')

  // --- SiteSettings ---
  console.log('\n=== seeding siteSettings ===')
  for (const s of (data.siteSettings || [])) {
    await prisma.siteSetting.upsert({
      where: { id: s.id || 'global' },
      update: {
        siteName: s.siteName,
        tagline: s.tagline,
        logoUrl: s.logoUrl,
        faviconUrl: s.faviconUrl,
        contactEmail: s.contactEmail,
        contactAddress: s.contactAddress,
        contactPhone: s.contactPhone,
        socialFacebook: s.socialFacebook,
        socialInstagram: s.socialInstagram,
        socialYoutube: s.socialYoutube,
        authorName: s.authorName,
        newsletterHeadline: s.newsletterHeadline,
        newsletterSubtext: s.newsletterSubtext,
        footerCopyright: s.footerCopyright,
        primaryColor: s.primaryColor,
        gaMeasurementId: s.gaMeasurementId,
        gtmId: s.gtmId,
        verificationGoogle: s.verificationGoogle,
        verificationBing: s.verificationBing,
        updatedAt: toDate(s.updatedAt) ?? new Date(),
      },
      create: {
        id: s.id || 'global',
        siteName: s.siteName || 'Peredam Mobil Jakarta',
        tagline: s.tagline,
        logoUrl: s.logoUrl,
        faviconUrl: s.faviconUrl,
        contactEmail: s.contactEmail,
        contactAddress: s.contactAddress,
        contactPhone: s.contactPhone,
        socialFacebook: s.socialFacebook,
        socialInstagram: s.socialInstagram,
        socialYoutube: s.socialYoutube,
        authorName: s.authorName,
        newsletterHeadline: s.newsletterHeadline,
        newsletterSubtext: s.newsletterSubtext,
        footerCopyright: s.footerCopyright,
        primaryColor: s.primaryColor,
        gaMeasurementId: s.gaMeasurementId,
        gtmId: s.gtmId,
        verificationGoogle: s.verificationGoogle,
        verificationBing: s.verificationBing,
        updatedAt: toDate(s.updatedAt) ?? new Date(),
      },
    })
  }
  console.log('  ✓ siteSettings done')

  // --- Summary ---
  console.log('\n=== seed complete ===')
  console.log('  categories:', await prisma.category.count())
  console.log('  tags:', await prisma.tag.count())
  console.log('  articles:', await prisma.article.count())
  console.log('  articleTags:', await prisma.articleTag.count())
  console.log('  products:', await prisma.product.count())
  console.log('  faqs:', await prisma.faq.count())
  console.log('  subscribers:', await prisma.subscriber.count())
  console.log('  comments:', await prisma.comment.count())
  console.log('  siteSettings:', await prisma.siteSetting.count())
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
