// Client for the Foro Ágora Marcus Aurelius API. Built per-philosopher so more can be added later.
export const MARCUS_API = "https://marcus-api.foroagora.org/v1";

export interface MarcusQuote {
  id: string;
  book: number;
  roman: string;
  point: number;
  text: string;
}

export interface MarcusBook {
  book: number;
  roman: string;
  title: string;
  quoteCount: number;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${MARCUS_API}${path}`);
  if (!res.ok) throw new Error(`Marcus API ${res.status}`);
  return (await res.json()) as T;
}

export const fetchDailyQuote = () => get<{ quote: MarcusQuote }>("/quotes/daily").then((r) => r.quote);
export const fetchRandomQuote = () => get<{ quote: MarcusQuote }>("/quotes/random").then((r) => r.quote);
export const fetchBooks = () => get<{ books: MarcusBook[] }>("/books").then((r) => r.books);
export const fetchBook = (book: number) => get<{ points: MarcusQuote[] }>(`/books/${book}`).then((r) => r.points);
