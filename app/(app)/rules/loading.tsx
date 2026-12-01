import { SkeletonStack } from "@/components/ui/skeleton";
import { TabScreen } from "@/components/ui/tab-screen";
import { TAB_COPY } from "@/lib/routes";

export default function RulesLoading() {
  return (
    <TabScreen {...TAB_COPY.rules}>
      <SkeletonStack heights={["h-36", "h-72", "h-56"]} />
    </TabScreen>
  );
}
