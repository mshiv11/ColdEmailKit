import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense, cache } from "react"
import { CopyCodeButton } from "~/app/(web)/deals/[slug]/copy-code-button"
import { Badge } from "~/components/common/badge"
import { Button } from "~/components/common/button"
import { Card } from "~/components/common/card"
import { H2, H5 } from "~/components/common/heading"
import { Icon } from "~/components/common/icon"
import { Link } from "~/components/common/link"
import { Stack } from "~/components/common/stack"
import { AdCard, AdCardSkeleton } from "~/components/web/ads/ad-card"
import { Discount } from "~/components/web/discount"
import { ExternalLink } from "~/components/web/external-link"
import { OverlayImage } from "~/components/web/overlay-image"
import { FAQSchema } from "~/components/web/seo/faq-schema"
import { Breadcrumbs } from "~/components/web/ui/breadcrumbs"
import { FaviconImage } from "~/components/web/ui/favicon"
import { IntroDescription, IntroTitle } from "~/components/web/ui/intro"
import { Section } from "~/components/web/ui/section"
import { VerifiedBadge } from "~/components/web/verified-badge"
import { config } from "~/config"
import { metadataConfig } from "~/config/metadata"
import {
  generateBreadcrumbSchema,
  generateSoftwareApplicationSchema,
  jsonLdScriptProps,
  wrapInGraph,
} from "~/lib/schemas"
import { findTool, findTools } from "~/server/web/tools/queries"

export const revalidate = 604800 // Cache for 7 days

type PageProps = {
  params: Promise<{ slug: string }>
}

const getDiscountedTool = cache(async ({ params }: PageProps) => {
  const { slug } = await params
  const tool = await findTool({ where: { slug } })

  const hasDiscount = Boolean(tool?.discountAmount?.trim() || tool?.discountCode?.trim())
  if (!tool || !hasDiscount) {
    notFound()
  }

  return tool
})

export const generateStaticParams = async () => {
  const tools = await findTools({
    where: {
      OR: [
        { AND: [{ discountAmount: { not: null } }, { discountAmount: { not: "" } }] },
        { AND: [{ discountCode: { not: null } }, { discountCode: { not: "" } }] },
      ],
    },
  })

  return tools.map(({ slug }) => ({ slug }))
}

export const generateMetadata = async (props: PageProps): Promise<Metadata> => {
  const tool = await getDiscountedTool(props)
  const code = tool.discountCode?.trim()
  const amount = tool.discountAmount?.trim()
  const url = `/deals/${tool.slug}`

  const title = `${tool.name} Black Friday Deal & Discount Code${amount ? ` (${amount})` : ""}`
  const description = `Get ${amount || "an exclusive discount"} on ${tool.name}${code ? ` with promo code ${code}` : ""}. ${tool.tagline || tool.description || ""}`

  return {
    title,
    description,
    keywords: [
      `${tool.name} black friday deal`,
      `${tool.name} discount code`,
      `${tool.name} promo code`,
      `${tool.name} coupon`,
      "sales tools black friday deals",
      "cold email software discounts",
    ],
    alternates: { ...metadataConfig.alternates, canonical: url },
    openGraph: { ...metadataConfig.openGraph, url, title, description },
  }
}

export default async function ToolDealPage(props: PageProps) {
  const tool = await getDiscountedTool(props)
  const code = tool.discountCode?.trim() || null
  const amount = tool.discountAmount?.trim() || null
  const dealUrl = tool.affiliateUrl || tool.websiteUrl
  const title = `${tool.name}${amount ? ` - ${amount}` : ""} Black Friday Deal`

  const breadcrumbItems = [
    { href: "/deals", name: "Deals" },
    { href: `/deals/${tool.slug}`, name: `${tool.name} Deal` },
  ]

  const faqs = [
    {
      question: `How do I claim the ${tool.name} deal?`,
      answer: code
        ? `Copy the promo code ${code}, click "Visit ${tool.name}", and enter the code at checkout to get ${amount || "your discount"}.`
        : `Click "Claim Discount" to visit ${tool.name} through our partner link. Your ${amount || "discount"} will be applied automatically.`,
    },
    {
      question: `Is this ${tool.name} discount verified?`,
      answer: `Yes, this ${tool.name} offer is listed directly on ${config.site.name} and checked for active availability.`,
    },
    {
      question: `Where can I learn more about ${tool.name} pricing and features?`,
      answer: `You can view full pricing details, verified user reviews, and alternatives on our ${tool.name} review page.`,
    },
  ]

  const jsonLd = wrapInGraph(
    generateBreadcrumbSchema(breadcrumbItems),
    generateSoftwareApplicationSchema(tool),
  )

  return (
    <div className="flex flex-col gap-12">
      <Section>
        <Section.Content>
          <Breadcrumbs items={breadcrumbItems} />

          <div className="flex flex-col gap-6">
            <Stack size="lg">
              <FaviconImage src={tool.faviconUrl} title={tool.name} className="size-10" />
              <div className="flex items-center gap-2 min-w-0">
                <IntroTitle>{title}</IntroTitle>
                {tool.owner?.role && tool.owner.role !== "admin" && <VerifiedBadge size="lg" />}
              </div>
            </Stack>

            {(tool.tagline || tool.description) && (
              <IntroDescription className="max-w-2xl">
                {tool.tagline || tool.description}
              </IntroDescription>
            )}

            <Card hover={false} className="gap-5 p-6">
              <Stack size="sm">
                <Badge variant="success">Exclusive Deal</Badge>
                <Badge variant="outline">Verified</Badge>
              </Stack>

              <Discount amount={amount} code={code} className="text-base" />

              {code ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-md border bg-background px-3.5 py-2 font-mono text-sm font-semibold uppercase tracking-wide">
                    <span>{code}</span>
                  </div>

                  <CopyCodeButton code={code} />

                  <Button
                    variant="primary"
                    size="md"
                    suffix={<Icon name="lucide/arrow-up-right" />}
                    asChild
                  >
                    <ExternalLink
                      href={dealUrl}
                      doFollow={tool.isFeatured}
                      eventName="click_website"
                      eventProps={{
                        url: tool.websiteUrl,
                        isFeatured: tool.isFeatured,
                        source: "deal_page",
                      }}
                    >
                      Visit {tool.name}
                    </ExternalLink>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    size="md"
                    suffix={<Icon name="lucide/arrow-up-right" />}
                    asChild
                  >
                    <ExternalLink
                      href={dealUrl}
                      doFollow={tool.isFeatured}
                      eventName="click_website"
                      eventProps={{
                        url: tool.websiteUrl,
                        isFeatured: tool.isFeatured,
                        source: "deal_page",
                      }}
                    >
                      Claim Discount
                    </ExternalLink>
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Discount is applied automatically via our link.
                  </span>
                </div>
              )}
            </Card>
          </div>

          {tool.screenshotUrl && (
            <OverlayImage
              href={dealUrl}
              doFollow={tool.isFeatured}
              eventName="click_website"
              eventProps={{
                url: tool.websiteUrl,
                isFeatured: tool.isFeatured,
                source: "deal_image",
              }}
              src={tool.screenshotUrl}
              alt={`Screenshot of ${tool.name} website`}
            >
              Visit {tool.name}
            </OverlayImage>
          )}

          {tool.description && (
            <div className="flex flex-col gap-4">
              <H2>About {tool.name}</H2>
              <p className="text-muted-foreground leading-relaxed">{tool.description}</p>
              <div>
                <Button variant="secondary" size="md" asChild>
                  <Link href={`/tools/${tool.slug}`}>
                    Read full {tool.name} review &amp; features
                  </Link>
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <H2>{tool.name} Deal FAQs</H2>
            <div className="flex flex-col gap-3">
              {faqs.map(faq => (
                <Card key={faq.question} hover={false} className="gap-2 p-5">
                  <H5 as="h3">{faq.question}</H5>
                  <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                </Card>
              ))}
            </div>
          </div>

          <FAQSchema faqs={faqs} />
        </Section.Content>

        <Section.Sidebar className="max-md:hidden">
          <Suspense fallback={<AdCardSkeleton />}>
            <AdCard where={{ type: "ToolPage" }} />
          </Suspense>

          {!!tool.categories.length && (
            <Card hover={false} className="gap-3">
              <H5 as="strong">Categories</H5>
              <Stack size="sm">
                {tool.categories.map(({ name, slug, fullPath }) => (
                  <Badge key={slug} asChild>
                    <Link href={`/categories/${fullPath}`}>{name}</Link>
                  </Badge>
                ))}
              </Stack>
            </Card>
          )}
        </Section.Sidebar>
      </Section>

      <script {...jsonLdScriptProps(jsonLd)} />
    </div>
  )
}
