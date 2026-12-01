import { SkeletonStack } from "@/components/ui/skeleton";
import { TabScreen } from "@/components/ui/tab-screen";
import { TAB_COPY } from "@/lib/routes";

export default function ProfileLoading() {
  return (
    <TabScreen {...TAB_COPY.profile}>
      <SkeletonStack heights={["h-14", "h-44", "h-40", "h-40"]} />
    </TabScreen>
  );
}
