/** On the hosted demo every visitor shares one saver, so actions only the saver's wallet takes are off. */
export function assertOwnerActionsOpen(action: string): void {
  if (process.env.AUTOPILOT_PUBLIC_DEMO === "1") {
    throw new Error(
      `${action} is turned off in the public demo, so the rule stays live for every visitor`,
    );
  }
}
