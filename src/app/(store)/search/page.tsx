import { texts } from "@/texts";
import { Suspense } from "react";
import { SearchView } from "@/components/store/views/SearchView";
import { Loading } from "@/components/DataState";

export const metadata = { title: texts.pageTitles.search };

export default function SearchPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SearchView />
    </Suspense>
  );
}
