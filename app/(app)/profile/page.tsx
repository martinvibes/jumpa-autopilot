import type { Metadata } from "next";
import { PqcStatus } from "@/components/profile/pqc-status";
import { ProfileIdentity } from "@/components/profile/profile-identity";
import { SoonRow } from "@/components/profile/soon-row";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { BellIcon } from "@/components/ui/icons/bell";
import { FaceIdIcon } from "@/components/ui/icons/face-id";
import { KeyIcon } from "@/components/ui/icons/key";
import {
  SettingCard,
  SettingRule,
  SettingSection,
} from "@/components/ui/setting-section";
import { TabScreen } from "@/components/ui/tab-screen";
import { shorten } from "@/lib/format";
import { profileOverview } from "@/lib/overview";
import { explorerAddress } from "@/lib/qorechain/network";
import { TAB_COPY } from "@/lib/routes";

export const metadata: Metadata = { title: "Me" };

/** A small "Copy" chip named after what it copies. */
function Copy({ value, what }: { value: string; what: string }) {
  return (
    <CopyButton
      value={value}
      label="Copy"
      name={`Copy ${what}`}
      variant="chip"
    />
  );
}

export default async function ProfilePage() {
  const { saver, relayer, agent, vault, chainId, evmChainId } =
    await profileOverview();
  return (
    <TabScreen {...TAB_COPY.profile}>
      <ProfileIdentity name={shorten(saver.cosmos, 8, 5)} />

      <SettingSection label="Saver wallet">
        <SettingCard>
          <FactRow
            label="Address"
            value={shorten(saver.cosmos, 9, 6)}
            href={explorerAddress(saver.cosmos)}
            note="Send testnet QOR here to top up"
            action={<Copy value={saver.cosmos} what="saver address" />}
          />
          <SettingRule />
          <FactRow
            label="EVM address"
            value={shorten(saver.evm, 6, 4)}
            href={explorerAddress(saver.evm)}
            note="Same account, EVM form"
            action={<Copy value={saver.evm} what="saver EVM address" />}
          />
          <SettingRule />
          <FactRow
            label="Post-quantum key"
            value={<PqcStatus registered={saver.pqc} />}
            note="Every wallet transaction is hybrid-signed"
          />
        </SettingCard>
      </SettingSection>

      <SettingSection label="Autopilot keys">
        <SettingCard>
          <FactRow
            label="Agent"
            value={shorten(agent, 6, 4)}
            note="secp256k1, signs saves, holds nothing"
            action={<Copy value={agent} what="agent address" />}
          />
          <SettingRule />
          <FactRow
            label="Relayer"
            value={shorten(relayer.cosmos, 9, 6)}
            href={explorerAddress(relayer.cosmos)}
            note="Submits saves and pays the fees"
            action={<Copy value={relayer.cosmos} what="relayer address" />}
          />
          <SettingRule />
          <FactRow
            label="Relayer PQ key"
            value={<PqcStatus registered={relayer.pqc} />}
          />
        </SettingCard>
      </SettingSection>

      <SettingSection label="Network">
        <SettingCard>
          <FactRow label="Chain" value="QoreChain testnet" />
          <SettingRule />
          <FactRow label="Chain ID" value={chainId} />
          <SettingRule />
          <FactRow label="EVM chain ID" value={String(evmChainId)} />
          {vault ? (
            <>
              <SettingRule />
              <FactRow
                label="Savings vault"
                value={shorten(vault, 6, 4)}
                href={explorerAddress(vault)}
                note="JumpaSavingsVault"
              />
            </>
          ) : null}
        </SettingCard>
      </SettingSection>

      <SettingSection label="Security">
        <SettingCard>
          <SoonRow Icon={FaceIdIcon} label="Biometrics" />
          <SettingRule />
          <SoonRow Icon={KeyIcon} label="Recovery phrase" />
          <SettingRule />
          <SoonRow Icon={BellIcon} label="Notifications" />
        </SettingCard>
      </SettingSection>
    </TabScreen>
  );
}
