import { Skeleton, SkeletonText, Stack } from "@chakra-ui/react";

export default function PortalLoading() {
  return (
    <Stack gap={6} aria-busy="true" aria-label="Loading">
      <Skeleton h="36px" w={{ base: "70%", md: "40%" }} rounded="lg" />
      <Skeleton h="110px" rounded="2xl" />
      <Stack bg="surface" rounded="2xl" p={6} borderWidth="1px" borderColor="line">
        <SkeletonText noOfLines={5} gap={4} />
      </Stack>
    </Stack>
  );
}
