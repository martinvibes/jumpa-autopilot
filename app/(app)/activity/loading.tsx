import { SkeletonStack } from "@/components/ui/skeleton";
import { TabScreen } from "@/components/ui/tab-screen";
import { TAB_COPY } from "@/lib/routes";

export default function ActivityLoading() {
  return (
    <TabScreen {...TAB_COPY.activity}>
      <SkeletonStack heights={["h-22", "h-8.25", "h-96"]} />
    </TabScreen>
  );
}
