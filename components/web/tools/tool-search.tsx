"use client"

import { useClickOutside, useDebouncedValue, useLocalStorage } from "@mantine/hooks"
import { cx } from "cva"
import { useRouter } from "next/navigation"
import { type ComponentProps, useEffect, useState } from "react"
import type { inferServerActionReturnData } from "zsa"
import { useServerAction } from "zsa-react"
import { searchItems } from "~/actions/search"
import { AnimatedContainer } from "~/components/common/animated-container"
import { Icon } from "~/components/common/icon"
import { Input } from "~/components/common/input"
import { Link } from "~/components/common/link"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/common/select"
import { Stack } from "~/components/common/stack"
import { ToolFilters } from "~/components/web/tools/tool-filters"
import { useFilters } from "~/contexts/filter-context"
import { getUrlHostname } from "~/utils/helpers"

export type ToolSearchProps = ComponentProps<"div"> & {
  placeholder?: string
}

export const ToolSearch = ({ className, placeholder, ...props }: ToolSearchProps) => {
  const router = useRouter()
  const { filters, isLoading, enableSort, enableFilters, updateFilters } = useFilters()

  const [inputValue, setInputValue] = useState(filters.q || "")
  const [debouncedQuery] = useDebouncedValue(inputValue, 300)
  const [isOpen, setIsOpen] = useState(false)
  const [results, setResults] = useState<inferServerActionReturnData<typeof searchItems>>()
  const containerRef = useClickOutside(() => setIsOpen(false))

  const [isFiltersOpen, setIsFiltersOpen] = useLocalStorage({
    key: "oa-filters-open",
    defaultValue: false,
  })

  const { execute, isPending: isSearching } = useServerAction(searchItems, {
    onSuccess: ({ data }) => {
      setResults(data)
    },
    onError: ({ err }) => {
      console.error(err)
      setResults(undefined)
    },
  })

  useEffect(() => {
    setInputValue(filters.q || "")
  }, [filters.q])

  useEffect(() => {
    const trimmed = debouncedQuery.trim()
    if (trimmed !== (filters.q || "")) {
      updateFilters({ q: trimmed || null })
    }

    if (trimmed.length > 0) {
      execute({ query: trimmed })
    } else {
      setResults(undefined)
    }
  }, [debouncedQuery])

  const [tools, alternatives, categories, comparisons, blog] = results || []
  const totalHits = results ? results.reduce((acc, curr) => acc + curr.estimatedTotalHits, 0) : 0
  const showDropdown = isOpen && inputValue.trim().length > 0

  const sortOptions = [
    { value: "default", label: "Order by" },
    { value: "publishedAt.desc", label: "Latest" },
    { value: "pageviews.desc", label: "Most Popular" },
    { value: "name.asc", label: "Name (A to Z)" },
    { value: "name.desc", label: "Name (Z to A)" },
    { value: "totalReviews.desc", label: "Most Reviews" },
    { value: "trustScore.desc", label: "Highest Trust Score" },
  ]

  return (
    <div ref={containerRef} className={cx("w-full", className)} {...props}>
      <Stack>
        <div className="relative grow min-w-0">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none">
            {isLoading || isSearching ? (
              <Icon name="lucide/loader" className="animate-spin" />
            ) : (
              <Icon name="lucide/search" />
            )}
          </div>

          <Input
            size="lg"
            value={inputValue}
            onFocus={() => setIsOpen(true)}
            onKeyDown={e => {
              if (e.key === "Escape" || e.key === "Enter") {
                setIsOpen(false)
              }
            }}
            onChange={e => {
              setInputValue(e.target.value)
              setIsOpen(true)
            }}
            placeholder={isLoading ? "Loading..." : placeholder || "Search tools, alternatives, comparisons..."}
            className="w-full truncate px-10"
          />

          {enableFilters && (
            <button
              type="button"
              className={cx(
                "absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-2 py-1.5 px-2.5 rounded-md",
                isFiltersOpen
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
              onClick={() => setIsFiltersOpen(prev => !prev)}
            >
              <Icon name="lucide/list-filter" className="size-4" />
              <span className="text-sm leading-none max-sm:sr-only">Filters</span>
            </button>
          )}

          {showDropdown && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-lg border bg-popover p-1.5 text-popover-foreground shadow-lg">
              {isSearching && !results && (
                <div className="px-3 py-4 text-center text-sm text-muted-foreground">
                  Searching...
                </div>
              )}

              {!isSearching && results && totalHits === 0 && (
                <div className="px-3 py-4 text-center text-sm text-muted-foreground">
                  No results found for "{inputValue.trim()}".
                </div>
              )}

              {!!tools?.hits.length && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Tools
                  </div>
                  {tools.hits.map(item => (
                    <Link
                      key={`tool-${item.slug}`}
                      href={`/tools/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      {item.faviconUrl && (
                        <img src={item.faviconUrl} alt="" width={16} height={16} className="shrink-0" />
                      )}
                      <span className="flex-1 truncate font-medium">{item.name}</span>
                      <span className="text-xs opacity-50">{getUrlHostname(item.websiteUrl)}</span>
                    </Link>
                  ))}
                </div>
              )}

              {!!alternatives?.hits.length && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Alternatives
                  </div>
                  {alternatives.hits.map(item => (
                    <Link
                      key={`alt-${item.slug}`}
                      href={item.href || `/alternatives/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      {item.faviconUrl ? (
                        <img src={item.faviconUrl} alt="" width={16} height={16} className="shrink-0" />
                      ) : (
                        <Icon name="lucide/replace" className="size-4 shrink-0 opacity-60" />
                      )}
                      <span className="flex-1 truncate font-medium">{item.name}</span>
                      {item.subtitle && <span className="text-xs opacity-50">{item.subtitle}</span>}
                    </Link>
                  ))}
                </div>
              )}

              {!!comparisons?.hits.length && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Comparisons
                  </div>
                  {comparisons.hits.map(item => (
                    <Link
                      key={`comp-${item.slug}`}
                      href={`/compare/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon name="lucide/columns-2" className="size-4 shrink-0 opacity-60" />
                      <span className="flex-1 truncate font-medium">{item.name}</span>
                    </Link>
                  ))}
                </div>
              )}

              {!!categories?.hits.length && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Categories
                  </div>
                  {categories.hits.map(item => (
                    <Link
                      key={`cat-${item.slug}`}
                      href={`/categories/${item.fullPath}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon name="lucide/tags" className="size-4 shrink-0 opacity-60" />
                      <span className="flex-1 truncate">{item.name}</span>
                    </Link>
                  ))}
                </div>
              )}

              {!!blog?.hits.length && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                    Blog Posts
                  </div>
                  {blog.hits.map(item => (
                    <Link
                      key={`blog-${item.slug}`}
                      href={`/blog/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon name="lucide/file-text" className="size-4 shrink-0 opacity-60" />
                      <span className="flex-1 truncate">{item.name}</span>
                    </Link>
                  ))}
                </div>
              )}

              {!!results && totalHits > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false)
                    router.refresh()
                  }}
                  className="w-full border-t px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Found {totalHits} results — press Enter to filter list below
                </button>
              )}
            </div>
          )}
        </div>

        {enableSort && (
          <Select value={filters.sort} onValueChange={sort => updateFilters({ sort })}>
            <SelectTrigger
              size="lg"
              className="w-auto min-w-36 max-sm:flex-1"
              aria-label="Order by"
            >
              <SelectValue placeholder="Order by" />
            </SelectTrigger>

            <SelectContent align="end">
              {sortOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Stack>

      <AnimatedContainer height>
        {enableFilters && isFiltersOpen && <ToolFilters className="pt-3" />}
      </AnimatedContainer>
    </div>
  )
}
