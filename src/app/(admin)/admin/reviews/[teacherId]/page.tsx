/** One teacher profile under review. */
import { ReviewDetailScreen } from "@/features/teacher/ui/review-detail-screen";

export default async function ReviewDetailPage({ params }: { params: Promise<{ teacherId: string }> }) {
  const { teacherId } = await params;
  return <ReviewDetailScreen teacherId={teacherId} />;
}
