"use server"

import { ComparisonStatus, ToolStatus } from "@prisma/client"
import { z } from "zod"
import { createServerAction } from "zsa"
import { db } from "~/services/db"
import { tryCatch } from "~/utils/helpers"

export type ToolSearchResult = {
  slug: string
  name: string
  websiteUrl: string
  faviconUrl?: string
}

export type AlternativeSearchResult = {
  slug: string
  name: string
  faviconUrl?: string
  href?: string
  subtitle?: string
}

export type CategorySearchResult = {
  slug: string
  name: string
  fullPath: string
}

export type ComparisonSearchResult = {
  slug: string
  name: string
}

export type BlogSearchResult = {
  slug: string
  name: string
}

export type SearchCategoryResult<T> = {
  hits: T[]
  estimatedTotalHits: number
  processingTimeMs: number
}

export type SearchResultsTuple = [
  SearchCategoryResult<ToolSearchResult>,
  SearchCategoryResult<AlternativeSearchResult>,
  SearchCategoryResult<CategorySearchResult>,
  SearchCategoryResult<ComparisonSearchResult>,
  SearchCategoryResult<BlogSearchResult>,
]

const emptyResults = (): SearchResultsTuple => [
  { hits: [], estimatedTotalHits: 0, processingTimeMs: 0 },
  { hits: [], estimatedTotalHits: 0, processingTimeMs: 0 },
  { hits: [], estimatedTotalHits: 0, processingTimeMs: 0 },
  { hits: [], estimatedTotalHits: 0, processingTimeMs: 0 },
  { hits: [], estimatedTotalHits: 0, processingTimeMs: 0 },
]

export const searchItems = createServerAction()
  .input(z.object({ query: z.string().trim() }))
  .handler(async ({ input: { query } }): Promise<SearchResultsTuple> => {
    const start = performance.now()

    if (!query) {
      return emptyResults()
    }

    const { data, error } = await tryCatch(
      (async (): Promise<SearchResultsTuple> => {
        const tStart = performance.now()
        const aStart = performance.now()
        const cStart = performance.now()
        const compStart = performance.now()
        const bStart = performance.now()

        const [toolsRaw, alternativesRaw, categoriesRaw, comparisonsRaw, postsRaw] =
          await Promise.all([
            db.tool.findMany({
              where: {
                status: ToolStatus.Published,
                OR: [
                  { name: { contains: query, mode: "insensitive" } },
                  { tagline: { contains: query, mode: "insensitive" } },
                  { description: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                  { alternatives: { some: { name: { contains: query, mode: "insensitive" } } } },
                  { categories: { some: { name: { contains: query, mode: "insensitive" } } } },
                ],
              },
              select: {
                id: true,
                slug: true,
                name: true,
                websiteUrl: true,
                faviconUrl: true,
                alternatives: {
                  select: { slug: true, name: true, faviconUrl: true },
                  take: 8,
                },
                categories: {
                  select: { slug: true },
                  take: 3,
                },
              },
              orderBy: [{ isFeatured: "desc" }, { score: "desc" }],
              take: 10,
            }),

            db.alternative.findMany({
              where: {
                OR: [
                  { name: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                  { description: { contains: query, mode: "insensitive" } },
                ],
              },
              select: {
                slug: true,
                name: true,
                faviconUrl: true,
              },
              orderBy: { pageviews: "desc" },
              take: 10,
            }),

            db.category.findMany({
              where: {
                OR: [
                  { name: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                  { description: { contains: query, mode: "insensitive" } },
                ],
              },
              select: {
                slug: true,
                name: true,
                fullPath: true,
              },
              take: 10,
            }),

            db.comparison.findMany({
              where: {
                status: ComparisonStatus.Published,
                OR: [
                  { customTitle: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                  { tool1: { name: { contains: query, mode: "insensitive" } } },
                  { tool2: { name: { contains: query, mode: "insensitive" } } },
                ],
              },
              select: {
                slug: true,
                customTitle: true,
                tool1: { select: { name: true, slug: true } },
                tool2: { select: { name: true, slug: true } },
              },
              take: 10,
            }),

            db.blogPost.findMany({
              where: {
                OR: [
                  { title: { contains: query, mode: "insensitive" } },
                  { slug: { contains: query, mode: "insensitive" } },
                  { description: { contains: query, mode: "insensitive" } },
                ],
              },
              select: {
                slug: true,
                title: true,
              },
              take: 10,
            }),
          ])

        // Prioritize exact/name-matching tools at the top
        const qLower = query.toLowerCase()
        const sortedTools = [...toolsRaw].sort((a, b) => {
          const aExact = a.name.toLowerCase() === qLower ? 2 : a.name.toLowerCase().includes(qLower) ? 1 : 0
          const bExact = b.name.toLowerCase() === qLower ? 2 : b.name.toLowerCase().includes(qLower) ? 1 : 0
          return bExact - aExact
        })

        const toolHits: ToolSearchResult[] = sortedTools.map(t => ({
          slug: t.slug,
          name: t.name,
          websiteUrl: t.websiteUrl,
          faviconUrl: t.faviconUrl ?? undefined,
        }))

        // Build Alternatives hits:
        // 1. Direct Alternative pages from db.alternative
        const altHits: AlternativeSearchResult[] = alternativesRaw.map(a => ({
          slug: a.slug,
          name: `Alternatives to ${a.name.trim()}`,
          faviconUrl: a.faviconUrl ?? undefined,
          href: `/alternatives/${a.slug}`,
        }))
        const seenAltSlugs = new Set(alternativesRaw.map(a => a.slug))

        // 2. For top matching tools that don't have a dedicated db.alternative page,
        // add an "Alternatives to <Tool>" entry linking to its alternatives section
        const primaryTool = sortedTools.find(
          t => t.name.toLowerCase().includes(qLower) || t.slug.toLowerCase().includes(qLower),
        )

        if (primaryTool && !seenAltSlugs.has(primaryTool.slug)) {
          altHits.unshift({
            slug: `${primaryTool.slug}-alternatives`,
            name: `Alternatives to ${primaryTool.name}`,
            faviconUrl: primaryTool.faviconUrl ?? undefined,
            href: `/tools/${primaryTool.slug}#related-alternatives`,
            subtitle: "View similar tools",
          })
        }

        // Build Comparisons hits:
        // 1. Explicit published comparisons from db.comparison
        const compHits: ComparisonSearchResult[] = comparisonsRaw.map(c => ({
          slug: c.slug || [c.tool1.slug, c.tool2.slug].sort().join("-vs-"),
          name: c.customTitle || `${c.tool1.name} vs ${c.tool2.name}`,
        }))
        const seenCompSlugs = new Set(compHits.map(c => c.slug))

        // 2. Dynamic comparisons for the primary matched tool against its published competitors
        if (primaryTool && compHits.length < 6) {
          const altSlugs = primaryTool.alternatives.map(a => a.slug)
          const categorySlugs = primaryTool.categories.map(c => c.slug)

          // Prefer direct alternatives first, then category-matched tools
          const [directAltTools, categoryTools] = await Promise.all([
            altSlugs.length
              ? db.tool.findMany({
                where: {
                  status: ToolStatus.Published,
                  id: { not: primaryTool.id },
                  slug: { in: altSlugs },
                },
                select: { slug: true, name: true },
                orderBy: [{ isFeatured: "desc" }, { score: "desc" }],
                take: 8,
              })
              : Promise.resolve([]),
            categorySlugs.length
              ? db.tool.findMany({
                where: {
                  status: ToolStatus.Published,
                  id: { not: primaryTool.id },
                  ...(altSlugs.length ? { slug: { notIn: altSlugs } } : {}),
                  categories: { some: { slug: { in: categorySlugs } } },
                },
                select: { slug: true, name: true },
                orderBy: [{ isFeatured: "desc" }, { score: "desc" }],
                take: 8,
              })
              : Promise.resolve([]),
          ])

          const competitorTools = [...directAltTools, ...categoryTools]

          for (const comp of competitorTools) {
            if (compHits.length >= 6) break
            const canonicalSlug =
              primaryTool.slug < comp.slug
                ? `${primaryTool.slug}-vs-${comp.slug}`
                : `${comp.slug}-vs-${primaryTool.slug}`

            if (!seenCompSlugs.has(canonicalSlug)) {
              seenCompSlugs.add(canonicalSlug)
              compHits.push({
                slug: canonicalSlug,
                name: `${primaryTool.name} vs ${comp.name}`,
              })
            }
          }
        }

        return [
          {
            hits: toolHits,
            estimatedTotalHits: toolHits.length,
            processingTimeMs: Math.round(performance.now() - tStart),
          },
          {
            hits: altHits,
            estimatedTotalHits: altHits.length,
            processingTimeMs: Math.round(performance.now() - aStart),
          },
          {
            hits: categoriesRaw.map(c => ({
              slug: c.slug,
              name: c.name,
              fullPath: c.fullPath,
            })),
            estimatedTotalHits: categoriesRaw.length,
            processingTimeMs: Math.round(performance.now() - cStart),
          },
          {
            hits: compHits,
            estimatedTotalHits: compHits.length,
            processingTimeMs: Math.round(performance.now() - compStart),
          },
          {
            hits: postsRaw.map(p => ({ slug: p.slug, name: p.title })),
            estimatedTotalHits: postsRaw.length,
            processingTimeMs: Math.round(performance.now() - bStart),
          },
        ]
      })(),
    )

    console.log(`Search total time: ${Math.round(performance.now() - start)}ms`)

    if (error || !data) {
      console.error(error)
      return emptyResults()
    }

    return data
  })


