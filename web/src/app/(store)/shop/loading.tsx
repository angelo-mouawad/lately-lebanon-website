import { Skeleton } from "@/components/ui/Skeleton";
import { Container, ProductGridSkeleton } from "@/components/store/sections";

/** The outline of the shop while it loads: title, search bar, filters and a product grid. */
export default function Loading() {
  return (
    <Container>
      <div aria-busy="true" aria-label="Loading">
        <div className="flex flex-col gap-4 pt-10 pb-10 lg:pt-14 lg:pb-12">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-5 w-full max-w-md" />
        </div>
        <Skeleton className="h-11 w-full" />
        <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-12">
          <div className="hidden flex-col gap-3 lg:flex">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
          <ProductGridSkeleton columns={3} count={6} />
        </div>
      </div>
    </Container>
  );
}
