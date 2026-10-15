import { texts } from "@/texts";
import { ReviewsAdminView } from "@/components/admin/views/ReviewsAdminView";

export const metadata = { title: texts.pageTitles.adminReviews };

export default function ReviewsPage() {
  return <ReviewsAdminView />;
}
