"use client";

import { Box, Button, Flex, HStack, Input, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { motion } from "motion/react";
import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useState, type ReactNode } from "react";
import type { Paged } from "@/lib/types";

/**
 * Filterable, paginated grid shared by the portfolio and blog.
 * - Filter lives in the URL (?service=print) via nuqs, so views are shareable.
 * - The first page is server-rendered and seeded as initialData for the
 *   unfiltered view; further pages come from `endpoint` via useInfiniteQuery.
 * - With `search`, a search box adds ?q=… (debounced) to the URL and the request.
 */
export function PagedFeed<T extends { _id: string }>({
  endpoint,
  param,
  filters,
  initial,
  initialFilter,
  renderItem,
  columns = { base: 1, md: 2, lg: 3 },
  emptyLabel,
  search,
}: {
  endpoint: string;
  param: string;
  filters: { label: string; value: string }[];
  initial: Paged<T>;
  initialFilter: string;
  renderItem: (item: T) => ReactNode;
  columns?: Record<string, number>;
  emptyLabel: string;
  search?: { placeholder: string };
}) {
  const [filter, setFilter] = useQueryState(param, parseAsString.withDefault("").withOptions({ scroll: false }));
  const [term, setTerm] = useQueryState("q", parseAsString.withDefault("").withOptions({ scroll: false }));
  const [typed, setTyped] = useState(term);
  const activeTerm = search ? term.trim() : "";

  // Wait until typing pauses before searching.
  useEffect(() => {
    if (!search || typed === term) return;
    const t = setTimeout(() => setTerm(typed.trim() ? typed : null), 350);
    return () => clearTimeout(t);
  }, [search, typed, term, setTerm]);

  const query = useInfiniteQuery({
    queryKey: [endpoint, filter, activeTerm],
    queryFn: async ({ pageParam }) => {
      const q = activeTerm ? `&q=${encodeURIComponent(activeTerm)}` : "";
      const res = await fetch(`${endpoint}?${param}=${encodeURIComponent(filter)}${q}&offset=${pageParam}`);
      if (!res.ok) throw new Error("Failed to load");
      return (await res.json()) as Paged<T>;
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    initialData: filter === initialFilter && !activeTerm ? { pages: [initial], pageParams: [0] } : undefined,
  });

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;

  return (
    <Box>
      {search && (
        <Box role="search" position="relative" maxW={{ base: "full", md: "md" }} mb={6}>
          <Box
            position="absolute"
            left={4}
            top="50%"
            transform="translateY(-50%)"
            color="fg.muted"
            pointerEvents="none"
            zIndex={1}
          >
            <Search size={18} />
          </Box>
          <Input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={search.placeholder}
            aria-label={search.placeholder}
            size="lg"
            rounded="full"
            ps={11}
            pe={11}
            bg="surface"
            borderColor="line"
            _focusVisible={{ borderColor: "brand.cyan", outline: "none", boxShadow: "0 0 0 3px rgba(0,145,185,0.25)" }}
          />
          {typed && (
            <Button
              aria-label="Clear search"
              variant="ghost"
              size="sm"
              rounded="full"
              position="absolute"
              right={2}
              top="50%"
              transform="translateY(-50%)"
              zIndex={1}
              onClick={() => {
                setTyped("");
                setTerm(null);
              }}
            >
              <X size={16} />
            </Button>
          )}
        </Box>
      )}
      {/* One swipeable row on phones, wrapping rows on larger screens. */}
      <HStack
        as="nav"
        aria-label="Filter"
        gap={2}
        mb={10}
        flexWrap={{ base: "nowrap", md: "wrap" }}
        overflowX={{ base: "auto", md: "visible" }}
        mx={{ base: -4, md: 0 }}
        px={{ base: 4, md: 0 }}
        pb={{ base: 2, md: 0 }}
        css={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
      >
        {[{ label: "All", value: "" }, ...filters].map((f) => {
          const active = f.value === filter;
          return (
            <Button
              key={f.value}
              size="sm"
              rounded="full"
              px={5}
              flexShrink={0}
              variant={active ? "solid" : "outline"}
              colorPalette="brand"
              aria-pressed={active}
              onClick={() => setFilter(f.value || null)}
            >
              {f.label}
            </Button>
          );
        })}
      </HStack>

      {query.isPending ? (
        <Flex justify="center" py={20}>
          <Spinner color="heading" size="lg" />
        </Flex>
      ) : query.isError ? (
        <Text color="red.600">Something went wrong loading this list. Please refresh.</Text>
      ) : items.length === 0 ? (
        <Text color="fg.muted" py={10}>
          {activeTerm ? `Nothing matches “${activeTerm}”. Try fewer or different words.` : emptyLabel}
        </Text>
      ) : (
        <>
        {activeTerm && (
          <Text color="fg.muted" mb={6} aria-live="polite">
            {total} {total === 1 ? "result" : "results"} for “{activeTerm}”
          </Text>
        )}
        <SimpleGrid columns={columns} gap={{ base: 8, md: 10 }}>
          {items.map((item) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              {renderItem(item)}
            </motion.div>
          ))}
        </SimpleGrid>
        </>
      )}

      {query.hasNextPage && (
        <Flex justify="center" mt={14}>
          <Button
            onClick={() => query.fetchNextPage()}
            loading={query.isFetchingNextPage}
            variant="outline"
            colorPalette="brand"
            rounded="full"
            size="lg"
            px={10}
          >
            Load more
          </Button>
        </Flex>
      )}
    </Box>
  );
}
