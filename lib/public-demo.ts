/** True on the hosted demo, where every visitor shares one saver. */
export const isPublicDemo = (): boolean =>
  process.env.AUTOPILOT_PUBLIC_DEMO === "1";

/** On the hosted demo, actions only the saver's wallet takes are off. */
export function assertOwnerActionsOpen(action: string): void {
  if (isPublicDemo()) {
    throw new Error(
      `${action} is turned off in the public demo, so the rule stays live for every visitor`,
    );
  }
}
