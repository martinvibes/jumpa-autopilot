import type { Metadata } from "next";
import Link from "next/link";
import { AutopilotCard } from "@/components/profile/autopilot-card";
import { ProfileIdentity } from "@/components/profile/profile-identity";
import { ProfileSheetRow } from "@/components/profile/profile-sheet-row";
import { SoonRow } from "@/components/profile/soon-row";
import { CopyButton } from "@/components/ui/copy-button";
import { DetailList } from "@/components/ui/detail-list";
import { CircleInformationIcon } from "@/components/ui/icons/circle-information";
import { DialpadCircleIcon } from "@/components/ui/icons/dialpad-circle";
import { FaceIdIcon } from "@/components/ui/icons/face-id";
import { FileIcon } from "@/components/ui/icons/file";
import { GlobeIcon } from "@/components/ui/icons/globe";
import { KeyIcon } from "@/components/ui/icons/key";
import { LinkIcon } from "@/components/ui/icons/link";
import { LockIcon } from "@/components/ui/icons/lock";
import { MessageCircleQuestionIcon } from "@/components/ui/icons/message-circle-question";
import { MoneybagIcon } from "@/components/ui/icons/moneybag";
import { QrCodeIcon } from "@/components/ui/icons/qr-code";
import { SendAltIcon } from "@/components/ui/icons/send-alt";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { SlidersIcon } from "@/components/ui/icons/sliders";
import { WalletIcon } from "@/components/ui/icons/wallet";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import { SettingLink, SettingRow } from "@/components/ui/setting-row";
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
import { version } from "@/package.json";

export const metadata: Metadata = { title: "Me" };

const ICON = "size-6 shrink-0 text-jumpa-primary-600";
const REPO = "https://github.com/martinvibes/jumpa-autopilot";

const NOTE = "text-xs leading-4.5 text-jumpa-neutral-500";
const ACTION =
  "flex h-10.75 items-center justify-center rounded-panel border border-jumpa-primary-50 text-xs leading-3.5 font-medium tracking-jumpa text-jumpa-black tap active:scale-[0.98]";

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

function pqcText(registered: boolean | null) {
  if (registered === null) return "Could not check";
  return registered ? "Registered" : "Not registered";
}

export default async function ProfilePage() {
  const { saver, relayer, agent, vault, chainId, evmChainId, rule } =
    await profileOverview();
  const linked = Boolean(rule.perSaveCapQor);

  return (
    <TabScreen {...TAB_COPY.profile}>
      <div className="flex flex-col gap-5">
        <ProfileIdentity
          handle={shorten(saver.cosmos, 8, 5)}
          address={saver.cosmos}
          pqc={saver.pqc}
        />
        <AutopilotCard rule={rule} />
      </div>

      <SettingSection label="Your wallet">
        <SettingCard>
          <SettingRow
            icon={<WalletIcon className={ICON} />}
            label="QoreChain address"
            value={shorten(saver.cosmos, 10, 6)}
            action={<Copy value={saver.cosmos} what="wallet address" />}
          />
          <SettingRule />
          <SettingRow
            icon={<LinkIcon className={ICON} />}
            label="EVM address"
            value={shorten(saver.evm, 8, 6)}
            action={<Copy value={saver.evm} what="EVM address" />}
          />
          <SettingRule />
          <ProfileSheetRow
            icon={<QrCodeIcon className={ICON} />}
            label="Receive QOR"
            title="Receive QOR"
            sub="Send testnet QOR here from any QoreChain wallet"
          >
            <p className="rounded-3xl border border-jumpa-surface-faq bg-jumpa-neutral-50 px-4 py-4 text-center font-mono text-xs leading-5 break-all text-jumpa-black">
              {saver.cosmos}
            </p>
            <CopyButton
              value={saver.cosmos}
              label="Copy address"
              className="self-center"
            />
            <DetailList
              lines={[
                { label: "Network", value: "QoreChain testnet" },
                {
                  label: "EVM form",
                  value: shorten(saver.evm, 8, 6),
                  copy: saver.evm,
                },
                {
                  label: "Explorer",
                  value: "View address",
                  link: explorerAddress(saver.cosmos),
                },
              ]}
            />
          </ProfileSheetRow>
        </SettingCard>
      </SettingSection>

      <SettingSection label="Security">
        <SettingCard>
          <ProfileSheetRow
            icon={<ShieldCheckIcon className={ICON} />}
            label="Post-quantum key"
            value={`ML-DSA-87 · ${pqcText(saver.pqc)}`}
            title="Post-quantum key"
            sub="Read from the chain on every visit"
          >
            <DetailList
              lines={[
                { label: "Algorithm", value: "ML-DSA-87 (FIPS 204)" },
                { label: "Status", value: pqcText(saver.pqc) },
                { label: "Signing", value: "Hybrid · secp256k1 + ML-DSA-87" },
                {
                  label: "Account",
                  value: shorten(saver.cosmos, 8, 6),
                  copy: saver.cosmos,
                  link: explorerAddress(saver.cosmos),
                },
              ]}
            />
            <p className={NOTE}>
              Every transaction your wallet signs carries two signatures: the
              classical one wallets use today and an ML-DSA-87 one a quantum
              computer can't forge. The chain checks both.
            </p>
          </ProfileSheetRow>
          <SettingRule />
          <SoonRow Icon={FaceIdIcon} label="Biometrics" />
          <SettingRule />
          <SoonRow Icon={KeyIcon} label="Recovery phrase" />
          <SettingRule />
          <SoonRow Icon={DialpadCircleIcon} label="Transaction PIN" />
        </SettingCard>
      </SettingSection>

      <SettingSection label="Autopilot">
        <SettingCard>
          {linked ? (
            <>
              <ProfileSheetRow
                icon={<SlidersIcon className={ICON} />}
                label="Your rule"
                value={`${rule.perSaveCapQor} QOR a save · ${rule.dailyCapQor} QOR a day`}
                title="Your rule"
                sub="What the chain lets the agent do"
              >
                <DetailList
                  lines={[
                    { label: "Per save", value: `${rule.perSaveCapQor} QOR` },
                    { label: "Per day", value: `${rule.dailyCapQor} QOR` },
                    { label: "Used today", value: `${rule.spentTodayQor} QOR` },
                    {
                      label: "Only call",
                      value: `${rule.allowedCall?.fn ?? "deposit()"} on your vault`,
                    },
                    {
                      label: "Assets",
                      value: rule.assets.join(", ") || "QOR",
                    },
                    ...(rule.expiresAt
                      ? [{ label: "Key expires", at: rule.expiresAt }]
                      : []),
                  ]}
                />
                <Link prefetch={false} href="/rules" className={ACTION}>
                  Change it in Rules
                </Link>
              </ProfileSheetRow>
              <SettingRule />
            </>
          ) : null}
          <ProfileSheetRow
            icon={<KeyIcon className={ICON} />}
            label="Agent key"
            value={shorten(agent, 6, 4)}
            title="Agent key"
            sub="The only key Autopilot signs with"
          >
            <DetailList
              lines={[
                {
                  label: "Address",
                  value: shorten(agent, 8, 6),
                  copy: agent,
                },
                { label: "Curve", value: "secp256k1" },
                { label: "Holds", value: "No funds" },
                {
                  label: "Can call",
                  value: `${rule.allowedCall?.fn ?? "deposit()"} on your vault`,
                },
              ]}
            />
            <p className={NOTE}>
              Autopilot signs saves with this key. It holds nothing, and the
              chain checks every call it makes against your rule.
            </p>
          </ProfileSheetRow>
          {rule.state === "on" ? (
            <>
              <SettingRule />
              <SettingLink
                href="/rules"
                icon={LockIcon}
                label="Revoke agent"
                danger
              />
            </>
          ) : null}
        </SettingCard>
      </SettingSection>

      <SettingSection label="Network">
        <SettingCard>
          <SettingRow
            icon={<GlobeIcon className={ICON} />}
            label="Network"
            value="QoreChain testnet"
          />
          <SettingRule />
          <SettingRow
            icon={<LinkIcon className={ICON} />}
            label="Chain ID"
            value={chainId}
            action={<Copy value={chainId} what="chain ID" />}
          />
          <SettingRule />
          <SettingRow
            icon={<LinkIcon className={ICON} />}
            label="EVM chain ID"
            value={String(evmChainId)}
            action={<Copy value={String(evmChainId)} what="EVM chain ID" />}
          />
          <SettingRule />
          <SettingLink
            href={explorerAddress(relayer.cosmos)}
            icon={<SendAltIcon className={ICON} />}
            label="Relayer"
            value={shorten(relayer.cosmos, 10, 6)}
          />
          {vault ? (
            <>
              <SettingRule />
              <SettingLink
                href={explorerAddress(vault)}
                icon={<MoneybagIcon className={ICON} />}
                label="Savings vault"
                value={shorten(vault, 8, 6)}
              />
            </>
          ) : null}
        </SettingCard>
      </SettingSection>

      <SettingSection label="Help & about">
        <SettingCard>
          <SettingLink
            href="/#faq"
            icon={<MessageCircleQuestionIcon className={ICON} />}
            label="FAQ"
          />
          <SettingRule />
          <SettingLink
            href={REPO}
            icon={<FileIcon className={ICON} />}
            label="Source code"
            value="github.com/martinvibes/jumpa-autopilot"
          />
          <SettingRule />
          <SettingRow
            icon={<WalletPlusIcon className={ICON} />}
            label="Built on Jumpa"
            value="Jumpa's wallet screens and flows"
          />
          <SettingRule />
          <SettingRow
            icon={<CircleInformationIcon className={ICON} />}
            label="Version"
            value={`${version} · testnet`}
          />
        </SettingCard>
      </SettingSection>
    </TabScreen>
  );
}
