import { Skeleton } from "@/components/ui/Skeleton";
import { Container, ProductGridSkeleton } from "@/components/store/sections";

/** Shown while a storefront page loads: the outline of a page title and a product grid, never a spinner. */
export default function Loading() {
  return (
    <Container>
      <div aria-busy="true" aria-label="Loading">
        <div className="flex flex-col gap-4 pt-10 pb-10 lg:pt-14 lg:pb-12">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-5 w-full max-w-md" />
        </div>
        <ProductGridSkeleton count={8} />
      </div>
    </Container>
  );
}
