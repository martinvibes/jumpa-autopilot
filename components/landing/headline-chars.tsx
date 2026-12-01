import { Fragment } from "react";
import { revealStep } from "@/components/landing/reveal";

/** Flips a line in character by character at first paint; words stay whole so it wraps as plain text. */
export function HeadlineChars({
  text,
  start = 0,
}: {
  text: string;
  start?: number;
}) {
  let index = start;

  return (
    <>
      {text
        .trim()
        .split(/\s+/)
        .map((word) => {
          // Each character carries its own step, which doubles as a stable key.
          const cells = Array.from(word, (char, offset) => ({
            char,
            step: index + offset,
          }));
          const at = index;
          index += cells.length;

          return (
            <Fragment key={`${at}-${word}`}>
              <span className="inline-block whitespace-nowrap">
                {cells.map((cell) => (
                  <span
                    key={cell.step}
                    style={revealStep(cell.step)}
                    className="flip-char inline-block"
                  >
                    {cell.char}
                  </span>
                ))}
              </span>{" "}
            </Fragment>
          );
        })}
    </>
  );
}

/** Where a line's characters stop, so the phrase after it carries on in step. */
export function countChars(text: string): number {
  return [...text.replace(/\s+/g, "")].length;
}
