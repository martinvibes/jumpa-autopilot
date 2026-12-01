/** Opens the chat with a message already typed for the saver to send. */
export const chatWith = (prompt: string) =>
  `/home/chat?q=${encodeURIComponent(prompt)}`;

/** Home with the New plan sheet already open. */
export const NEW_PLAN = "/home?plan=new";

/** Rules with the New smart trigger sheet already open. */
export const NEW_TRIGGER = "/rules?trigger=new";

/** Tab root headings, shared by each page and its loading state. */
export const TAB_COPY = {
  rules: { title: "Rules", sub: "What the chain lets your agent do" },
  activity: {
    title: "Activity",
    sub: "Every action and the chain's verdict on it",
  },
  profile: { title: "Me", sub: "Your wallet, its keys and the network" },
} as const;
