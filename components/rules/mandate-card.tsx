import type { ComponentType, SVGProps } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { ChevronDownIcon } from "@/components/ui/icons/chevron-down";
import { CircleCheckIcon } from "@/components/ui/icons/circle-check";
import { CircleInformationIcon } from "@/components/ui/icons/circle-information";
import { TriangleWarningIcon } from "@/components/ui/icons/triangle-warning";
import {
  SettingCard,
  SettingRule,
  SettingSection,
} from "@/components/ui/setting-section";
import { cn } from "@/lib/cn";
import { shorten } from "@/lib/format";
import type { MandateView } from "@/lib/overview";
import { explorerTx } from "@/lib/qorechain/network";

const VERDICT: Record<
  "true" | "false" | "null",
  { text: string; tone: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }
> = {
  true: {
    text: "Verified against your on-chain ML-DSA-87 key",
    tone: "bg-jumpa-success-50 text-jumpa-success-700",
    Icon: CircleCheckIcon,
  },
  false: {
    text: "Does not match the key registered on chain",
    tone: "bg-jumpa-danger-50 text-jumpa-danger",
    Icon: TriangleWarningIcon,
  },
  null: {
    text: "The chain did not answer, so it was not re-checked",
    tone: "bg-jumpa-warning-50 text-jumpa-warning",
    Icon: CircleInformationIcon,
  },
};

const bytes = (n: number) => `${n.toLocaleString("en-US")} B`;

/** The saver's signed mandate, re-verified against the chain on every view. */
export function MandateCard({
  mandate,
  current,
}: {
  mandate: MandateView;
  /** False once the agent is revoked or expired: the mandate is then history. */
  current: boolean;
}) {
  const verdict = VERDICT[String(mandate.verified) as keyof typeof VERDICT];
  return (
    <SettingSection label={current ? "Signed mandate" : "Last signed mandate"}>
      <SettingCard>
        <p
          className={cn(
            "flex items-center gap-2 rounded-row px-3 py-2.5 text-xs leading-4 font-medium",
            verdict.tone,
          )}
        >
          <verdict.Icon className="size-4.5 shrink-0" />
          {verdict.text}
        </p>
        <FactRow
          label="Signed with"
          value="secp256k1 + ML-DSA-87"
          note={`${bytes(mandate.classicalBytes)} + ${
            mandate.pqBytes === null ? "no PQ part" : bytes(mandate.pqBytes)
          } signatures`}
        />
        <SettingRule />
        <FactRow
          label="Mandate hash"
          value={shorten(mandate.hash, 8, 6)}
          note="sha256, carried in the link memo"
          action={
            <CopyButton
              value={mandate.hash}
              label="Copy"
              name="Copy mandate hash"
              variant="chip"
            />
          }
        />
        <SettingRule />
        <FactRow
          label="Link transaction"
          value={shorten(mandate.linkTx, 6, 6)}
          href={explorerTx(mandate.linkTx)}
        />
        <SettingRule />
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs leading-4 font-medium text-jumpa-primary-600 [&::-webkit-details-marker]:hidden">
            Read the mandate
            <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <pre className="mt-3 font-mono text-2xs leading-4 whitespace-pre-wrap break-words text-jumpa-neutral-775">
            {mandate.text}
          </pre>
        </details>
      </SettingCard>
    </SettingSection>
  );
}
