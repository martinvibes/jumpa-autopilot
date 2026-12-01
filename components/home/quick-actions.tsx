import { ActionGrid } from "./action-grid";
import type { AppActionId } from "./actions";
import { HomeSection } from "./home-section";

/** Live shortcuts first; what Jumpa brings next fills the rest of the second row. */
const HOME_ACTIONS: AppActionId[] = [
  "saveNow",
  "schedule",
  "rules",
  "activity",
  "send",
  "bills",
  "naira",
  "cards",
];

/** Two rows of shortcut tiles under the banner. */
export function QuickActions() {
  return (
    <HomeSection title="Quick Actions" className="gap-2.5">
      <ActionGrid actions={HOME_ACTIONS} />
    </HomeSection>
  );
}
