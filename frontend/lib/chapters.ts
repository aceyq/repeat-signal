/** The chapters of each story page, in order. The header reads this to say where the reader is. */
export interface Chapter {
  id: string;
  title: string;
}
export const STORIES: Record<string, Chapter[]> = {
  "/": [
    { id: "the-night", title: "One night" },
    { id: "knew", title: "What did they know?" },
    { id: "year", title: "A year of calls" },
    { id: "questions", title: "Choose a question" },
    { id: "reviews", title: "Who already knew?" },
    { id: "draw", title: "Draw what you expect" },
    { id: "contact", title: "What counts as contact" },
    { id: "turn", title: "Turn the question around" },
    { id: "machine", title: "Can software read this?" },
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
