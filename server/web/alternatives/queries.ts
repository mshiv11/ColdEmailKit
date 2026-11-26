import { performance } from "node:perf_hooks"
import { type Prisma, ToolStatus } from "@prisma/client"
import { unstable_cacheLife as cacheLife, unstable_cacheTag as cacheTag } from "next/cache"
import { alternativeManyPayload, alternativeOnePayload } from "~/server/web/alternatives/payloads"
import type { FilterSchema } from "~/server/web/shared/schema"
import { db } from "~/services/db"

export const searchAlternatives = async (
  search: FilterSchema,
  where?: Prisma.AlternativeWhereInput,
) => {
  "use cache"

  cacheTag("alternatives")
  cacheLife("max")

  const { q, page, sort, perPage } = search
  const start = performance.now()
  const skip = (page - 1) * perPage
  const take = perPage

  let orderBy: Prisma.AlternativeFindManyArgs["orderBy"] = { pageviews: "desc" }

  if (sort !== "default") {
    const [sortBy, sortOrder] = sort.split(".") as [keyof typeof orderBy, Prisma.SortOrder]
    orderBy = sortBy === "tools" ? { tools: { _count: sortOrder } } : { [sortBy]: sortOrder }
  }

  const whereQuery: Prisma.AlternativeWhereInput = {
    tools: { some: { status: ToolStatus.Published } },
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    }),
  }

  const [alternatives, totalCount] = await db.$transaction([
    db.alternative.findMany({
      where: { ...whereQuery, ...where },
      select: alternativeManyPayload,
      orderBy,
      take,
      skip,
    }),

    db.alternative.count({
      where: { ...whereQuery, ...where },
    }),
  ])

  console.log(`Alternatives search: ${Math.round(performance.now() - start)}ms`)

  const pageCount = Math.ceil(totalCount / perPage)
  return { alternatives, totalCount, pageCount }
}

export const findRelatedAlternativeIds = async ({ id }: { id: string }) => {
  "use cache"

  cacheTag(`related-alternative-ids-${id}`)
  cacheLife("days")

  const related = await db.alternative.findMany({
    where: {
      id: { not: id },
      tools: { some: { status: ToolStatus.Published } },
    },
    select: { id: true },
    orderBy: { pageviews: "desc" },
    take: 6,
  })

  return related.map(a => a.id)
}

export const findRelatedAlternatives = async ({ id }: { id: string }) => {
  "use cache"

  cacheTag(`related-alternatives-${id}`)
  cacheLife("days")

  const ids = await findRelatedAlternativeIds({ id })
  if (!ids.length) return []

  return await db.alternative.findMany({
    where: { id: { in: ids } },
    select: alternativeManyPayload,
  })
}

export const findFeaturedAlternatives = async ({
  where,
  ...args
}: Prisma.AlternativeFindManyArgs) => {
  "use cache"

  cacheTag("featured-alternatives")
  cacheLife("max")

  return await findAlternatives({
    where,
    orderBy: { tools: { _count: "desc" } },
    take: 6,
    ...args,
  })
}

export const findAlternatives = async ({
  where,
  orderBy,
  ...args
}: Prisma.AlternativeFindManyArgs) => {
  "use cache"

  cacheTag("alternatives")
  cacheLife("max")

  return db.alternative.findMany({
    ...args,
    orderBy: orderBy ?? { name: "asc" },
    where: { tools: { some: { status: ToolStatus.Published } }, ...where },
    select: alternativeManyPayload,
  })
}

export const findAlternativeSlugs = async ({
  where,
  orderBy,
  ...args
}: Prisma.AlternativeFindManyArgs) => {
  "use cache"

  cacheTag("alternatives")
  cacheLife("max")

  return db.alternative.findMany({
    ...args,
    orderBy: orderBy ?? { name: "asc" },
    where: { tools: { some: { status: ToolStatus.Published } }, ...where },
    select: { slug: true, updatedAt: true },
  })
}

export const findAlternative = async ({ ...args }: Prisma.AlternativeFindFirstArgs = {}) => {
  "use cache"

  cacheTag("alternative", `alternative-${args.where?.slug}`)
  cacheLife("max")

  return db.alternative.findFirst({
    ...args,
    select: alternativeOnePayload,
  })
}
