/** The chapters of each story page, in order. The header reads this to say where the reader is. */
export interface Chapter {
  id: string;
  title: string;
}
export const STORIES: Record<string, Chapter[]> = {
  "/": [
    { id: "the-night", title: "One night" },
    { id: "knew", title: "What they knew" },
    { id: "year", title: "A year of calls" },
    { id: "contact", title: "What counts as contact" },
    { id: "missing", title: "Who is missing" },
    { id: "reviews", title: "453 reviews" },
    { id: "machine", title: "Can a machine read them?" },
    { id: "next", title: "Back to that night" },
  ],
  "/research/recurrence": [
    { id: "the-record", title: "The record" },
    { id: "question", title: "A hundred thefts" },
    { id: "deal", title: "Deal the dates again" },
    { id: "next", title: "Until the next one" },
    { id: "where", title: "What the totals conceal" },
    { id: "doubt", title: "Trying to break it" },
    { id: "use", title: "Arriving in time" },
    { id: "back", title: "Back to that night" },
  ],
};
/** Anchors that used to be on the home page. A shared link to one of them still works. */
export const MOVED = ["the-record", "question", "deal", "where", "doubt", "use", "back"];
