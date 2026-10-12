import { Suspense } from "react";
import { SearchView } from "@/components/store/views/SearchView";
import { Loading } from "@/components/DataState";

export const metadata = { title: "بحث" };

export default function SearchPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SearchView />
    </Suspense>
  );
}
