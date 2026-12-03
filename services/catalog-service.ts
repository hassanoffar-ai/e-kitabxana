"use client";

import { apiRequest } from "./api-client";
import { Book } from "./books-service";

export interface CatalogBook {
  id: string;
  title: string;
  author: string;
  category: string;
  year: string;
  initialShelf: string;
  shelfLocation: string;
  copiesCount: number;
  availableCount: number;
  description?: string;
  isbn?: string;
  isAvailable: boolean;
}

export async function fetchCatalogBooks(): Promise<CatalogBook[]> {
  const books = await apiRequest<Book[]>("/books", { portal: "reader" });
  return books.map((b) => ({
    id: b.id,
    title: b.title,
    author: b.author,
    category: b.category,
    year: String(b.year || ""),
    initialShelf: b.initialShelf || "Mərkəzi Fond",
    shelfLocation: b.initialShelf || "Mərkəzi Fond",
    copiesCount: b.copiesCount,
    availableCount: b.availableCount,
    isAvailable: b.availableCount > 0,
    description: b.description || "",
    isbn: b.isbn || "",
  }));
}

export function filterCatalogBooks(
  books: CatalogBook[],
  queryText: string,
  categoryFilter: string = "all",
  onlyAvailable: boolean = false
): CatalogBook[] {
  const q = queryText.trim().toLowerCase();

  return books.filter((book) => {
    if (q) {
      const matchTitle = book.title.toLowerCase().includes(q);
      const matchAuthor = book.author.toLowerCase().includes(q);
      const matchCategory = book.category.toLowerCase().includes(q);
      const matchIsbn = book.isbn ? book.isbn.toLowerCase().includes(q) : false;
      if (!matchTitle && !matchAuthor && !matchCategory && !matchIsbn) {
        return false;
      }
    }

    if (categoryFilter !== "all" && book.category !== categoryFilter) {
      return false;
    }

    if (onlyAvailable && !book.isAvailable) {
      return false;
    }

    return true;
  });
}
