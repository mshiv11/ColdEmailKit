import type { Prisma } from "@prisma/client"
import type { Metadata } from "next"
import type { SearchParams } from "nuqs/server"
import { Suspense } from "react"
import { ToolListingSkeleton } from "~/components/web/tools/tool-listing"
import { ToolQuery } from "~/components/web/tools/tool-query"
import { Breadcrumbs } from "~/components/web/ui/breadcrumbs"
import { Intro, IntroDescription, IntroTitle } from "~/components/web/ui/intro"
import { config } from "~/config"
import { metadataConfig } from "~/config/metadata"
import {
  generateCollectionPageSchema,
  generateItemListSchema,
  jsonLdScriptProps,
  wrapInGraph,
} from "~/lib/schemas"
import { findTools } from "~/server/web/tools/queries"

export const revalidate = 604800 // Cache for 7 days (on-demand revalidation via revalidateTag handles freshness)

const TITLE = "Black Friday deals on Sales Tools"
const DESCRIPTION = `Save on top cold email, lead generation, and sales outreach software with verified Black Friday deals and exclusive coupon codes on ${config.site.name}.`

const dealsWhere: Prisma.ToolWhereInput = {
  OR: [
    { AND: [{ discountAmount: { not: null } }, { discountAmount: { not: "" } }] },
    { AND: [{ discountCode: { not: null } }, { discountCode: { not: "" } }] },
  ],
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "black friday sales tools",
    "black friday cold email deals",
    "sales tools deals",
    "cold email software discounts",
    "saas black friday deals",
    "promo codes",
  ],
  alternates: { ...metadataConfig.alternates, canonical: "/deals" },
  openGraph: { ...metadataConfig.openGraph, url: "/deals" },
}

type PageProps = {
  searchParams: Promise<SearchParams>
}

export default async function DealsPage(props: PageProps) {
  const tools = await findTools({
    where: dealsWhere,
    orderBy: [{ isFeatured: "desc" }, { score: "desc" }],
    take: 10,
  })

  const breadcrumbItems = [
    {
      href: "/deals",
      name: "Deals",
    },
  ]

  const itemListSchema = generateItemListSchema(tools, {
    name: TITLE,
    description: DESCRIPTION,
    url: "/deals",
    itemType: "SoftwareApplication",
    maxItems: 10,
  })

  const collectionPageSchema = generateCollectionPageSchema({
    name: TITLE,
    description: DESCRIPTION,
    url: "/deals",
    numberOfItems: tools.length,
    mainEntity: itemListSchema,
  })

  const jsonLd = wrapInGraph(collectionPageSchema)

  return (
    <>
      <Breadcrumbs items={breadcrumbItems} />

      <Intro>
        <IntroTitle>{TITLE}</IntroTitle>
        <IntroDescription className="max-w-2xl">{DESCRIPTION}</IntroDescription>
      </Intro>

      <Suspense fallback={<ToolListingSkeleton />}>
        <ToolQuery
          searchParams={props.searchParams}
          where={dealsWhere}
          search={{ placeholder: "Search deals..." }}
          overrideParams={{ perPage: 24 }}
          list={{ hrefPrefix: "/deals" }}
        />
      </Suspense>

      {/* JSON-LD CollectionPage Schema for SEO */}
      <script {...jsonLdScriptProps(jsonLd)} />
    </>
  )
}
