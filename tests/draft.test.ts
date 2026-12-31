import { expect, it } from "vitest";
import { moveStart } from "../src/web/draft.ts";

const draft = { room: "berlin", start: 11, end: 13, name: "Planning" };

it("changes the start time and keeps the length", () => {
  expect(moveStart(draft, 9, 18)).toEqual({ ...draft, start: 9, end: 11 });
});

it("never ends after closing time", () => {
  expect(moveStart(draft, 17, 18)).toMatchObject({ start: 17, end: 18 });
});
