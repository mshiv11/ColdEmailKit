import type { MetadataRoute } from "next"
import { db } from "~/services/db"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://coldemailkit.com"

  // Static routes
  const staticRoutes = [
    "",
    "/tools",
    "/deals",
    "/alternatives",
    "/categories",
    "/blog",
    "/about",
    "/privacy",
    "/terms",
    "/contact",
    "/compare",
  ].map(route => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }))

  // Blog posts
  const posts = await db.blogPost.findMany({ select: { slug: true, publishedAt: true } })
  const blogRoutes = posts.map(post => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.publishedAt,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }))

  // Tools
  const tools = await db.tool.findMany({
    where: {
      status: "Published",
    },
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const toolRoutes = tools.map(tool => ({
    url: `${baseUrl}/tools/${tool.slug}`,
    lastModified: tool.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }))

  // Deal pages for tools with active discounts
  const discountedTools = await db.tool.findMany({
    where: {
      status: "Published",
      OR: [
        { AND: [{ discountAmount: { not: null } }, { discountAmount: { not: "" } }] },
        { AND: [{ discountCode: { not: null } }, { discountCode: { not: "" } }] },
      ],
    },
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const dealRoutes = discountedTools.map(tool => ({
    url: `${baseUrl}/deals/${tool.slug}`,
    lastModified: tool.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }))

  // Categories
  const categories = await db.category.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const categoryRoutes = categories.map(category => ({
    url: `${baseUrl}/categories/${category.slug}`,
    lastModified: category.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }))

  // Alternatives (if they have valid pages)
  // Assuming /alternatives/[slug] exists and corresponds to tools/alternatives
  // Or referencing db.alternative
  const alternatives = await db.alternative.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const alternativeRoutes = alternatives.map(alt => ({
    url: `${baseUrl}/alternatives/${alt.slug}`,
    lastModified: alt.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }))

  // Comparisons
  const comparisons = await db.comparison.findMany({
    where: { status: "Published" },
    select: {
      tool1: { select: { slug: true } },
      tool2: { select: { slug: true } },
      updatedAt: true,
      publishedAt: true,
    },
  })

  const comparisonRoutes = comparisons.map(comp => {
    const slugs = [comp.tool1.slug, comp.tool2.slug].sort()
    const slug = `${slugs[0]}-vs-${slugs[1]}`
    return {
      url: `${baseUrl}/compare/${slug}`,
      lastModified: comp.publishedAt || comp.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }
  })

  // Integrations
  const integrations = await db.integration.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const integrationRoutes = integrations.map(integration => ({
    url: `${baseUrl}/integrations/${integration.slug}`,
    lastModified: integration.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }))

  return [
    ...staticRoutes,
    ...blogRoutes,
    ...toolRoutes,
    ...dealRoutes,
    ...categoryRoutes,
    ...alternativeRoutes,
    ...comparisonRoutes,
    ...integrationRoutes,
  ]
}
