import { Button } from "@/components/ui/button";
import { SettingSection } from "@/components/ui/setting-section";
import type { AgentState } from "@/lib/overview";
import { chatWith } from "@/lib/routes";
import { RevokeAgent } from "./revoke-agent";

/** Change or kill the rule while it is live; start a new one once it is not. */
export function RuleActions({ state }: { state: AgentState }) {
  if (state === "unknown") return null;
  if (state !== "on") {
    return (
      <Button
        href={chatWith("Help me set up a savings rule")}
        variant="brandAccent"
        size="sheet"
      >
        Turn Autopilot on
      </Button>
    );
  }
  return (
    <SettingSection label="Controls">
      <Button
        href={chatWith("I want to change my savings limits")}
        variant="softStrong"
        size="sheet"
      >
        Change limits
      </Button>
      <RevokeAgent />
    </SettingSection>
  );
}
