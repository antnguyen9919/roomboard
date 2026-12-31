export interface Draft {
  room: string;
  start: number;
  end: number;
  name: string;
}

/** A new start time moves the end time too, so that the booking keeps its length. */
export const moveStart = (draft: Draft, start: number, closes: number): Draft => ({
  ...draft,
  start,
  end: Math.min(start + draft.end - draft.start, closes),
});
