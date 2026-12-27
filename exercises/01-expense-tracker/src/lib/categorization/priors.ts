import { EXPENSE_CATEGORIES, ExpenseCategory } from "@/types/expense";
import { PriorTerm } from "@/types/categorization";
import { normalizePriorTerm } from "./tokenizer";

/**
 * Compile-checked 6-category cold-start lexical priors (weights in [1.0, 2.5]).
 * Balanced per-category baseline mass (~50 weight each) prevents small-N skew
 * while folding directly into Tier 2 Naive Bayes as Dirichlet pseudo-counts.
 */
export const COLD_START_PRIORS: Record<ExpenseCategory, readonly PriorTerm[]> = {
  Food: [
    { term: "coffee", weight: 2.2 },
    { term: "coffee shop", weight: 2.4 },
    { term: "groceries", weight: 2.5 },
    { term: "grocery", weight: 2.5 },
    { term: "supermarket", weight: 2.4 },
    { term: "restaurant", weight: 2.4 },
    { term: "dinner", weight: 2.2 },
    { term: "lunch", weight: 2.2 },
    { term: "breakfast", weight: 2.2 },
    { term: "cafe", weight: 2.1 },
    { term: "bakery", weight: 2.1 },
    { term: "bistro", weight: 2.0 },
    { term: "pizza", weight: 2.2 },
    { term: "burger", weight: 2.1 },
    { term: "sushi", weight: 2.2 },
    { term: "sandwich", weight: 2.0 },
    { term: "bagel", weight: 2.0 },
    { term: "espresso", weight: 2.1 },
    { term: "latte", weight: 2.1 },
    { term: "takeout", weight: 2.1 },
    { term: "diner", weight: 2.0 },
    { term: "trader joes", weight: 2.5 },
    { term: "whole foods", weight: 2.5 },
    { term: "starbucks", weight: 2.3 },
    { term: "chipotle", weight: 2.2 },
    { term: "snack", weight: 1.7 },
    { term: "pantry", weight: 1.8 },
    { term: "produce", weight: 1.9 },
  ],
  Transportation: [
    { term: "uber", weight: 2.4 },
    { term: "lyft", weight: 2.4 },
    { term: "rideshare", weight: 2.4 },
    { term: "taxi", weight: 2.3 },
    { term: "transit", weight: 2.3 },
    { term: "metro", weight: 2.3 },
    { term: "subway", weight: 2.3 },
    { term: "train", weight: 2.2 },
    { term: "bus", weight: 2.1 },
    { term: "fuel", weight: 2.4 },
    { term: "gas", weight: 2.2 },
    { term: "gas station", weight: 2.5 },
    { term: "petrol", weight: 2.3 },
    { term: "parking", weight: 2.3 },
    { term: "toll", weight: 2.2 },
    { term: "commute", weight: 2.1 },
    { term: "flight", weight: 2.2 },
    { term: "airline", weight: 2.3 },
    { term: "airport", weight: 2.1 },
    { term: "ferry", weight: 2.0 },
    { term: "car wash", weight: 2.3 },
    { term: "auto repair", weight: 2.3 },
    { term: "oil change", weight: 2.3 },
    { term: "tire", weight: 2.0 },
    { term: "mechanic", weight: 2.2 },
    { term: "mileage", weight: 1.9 },
    { term: "shell", weight: 1.9 },
    { term: "chevron", weight: 2.1 },
  ],
  Entertainment: [
    { term: "cinema", weight: 2.4 },
    { term: "movie", weight: 2.4 },
    { term: "theater", weight: 2.3 },
    { term: "theatre", weight: 2.3 },
    { term: "concert", weight: 2.4 },
    { term: "streaming", weight: 2.3 },
    { term: "netflix", weight: 2.4 },
    { term: "spotify", weight: 2.4 },
    { term: "hulu", weight: 2.3 },
    { term: "disney", weight: 2.2 },
    { term: "music", weight: 2.1 },
    { term: "game", weight: 2.1 },
    { term: "gaming", weight: 2.2 },
    { term: "arcade", weight: 2.2 },
    { term: "bowling", weight: 2.3 },
    { term: "museum", weight: 2.3 },
    { term: "comedy", weight: 2.2 },
    { term: "festival", weight: 2.2 },
    { term: "amusement", weight: 2.2 },
    { term: "popcorn", weight: 2.0 },
    { term: "ticket", weight: 2.0 },
    { term: "movie ticket", weight: 2.5 },
    { term: "concert ticket", weight: 2.5 },
    { term: "karaoke", weight: 2.2 },
    { term: "billiards", weight: 2.1 },
    { term: "podcast", weight: 1.8 },
    { term: "show", weight: 1.7 },
    { term: "nightlife", weight: 2.0 },
  ],
  Shopping: [
    { term: "clothing", weight: 2.4 },
    { term: "shirt", weight: 2.2 },
    { term: "jacket", weight: 2.3 },
    { term: "shoes", weight: 2.3 },
    { term: "sneakers", weight: 2.3 },
    { term: "socks", weight: 2.1 },
    { term: "apparel", weight: 2.3 },
    { term: "jeans", weight: 2.2 },
    { term: "dress", weight: 2.1 },
    { term: "hoodie", weight: 2.2 },
    { term: "furniture", weight: 2.3 },
    { term: "lamp", weight: 2.1 },
    { term: "desk lamp", weight: 2.4 },
    { term: "electronics", weight: 2.3 },
    { term: "headphones", weight: 2.3 },
    { term: "charger", weight: 2.1 },
    { term: "keyboard", weight: 2.2 },
    { term: "backpack", weight: 2.2 },
    { term: "accessories", weight: 2.1 },
    { term: "hardware", weight: 2.1 },
    { term: "cosmetics", weight: 2.2 },
    { term: "skincare", weight: 2.2 },
    { term: "bookstore", weight: 2.1 },
    { term: "household", weight: 2.0 },
    { term: "kitchenware", weight: 2.3 },
    { term: "boutique", weight: 2.1 },
    { term: "retail", weight: 2.0 },
    { term: "shopping", weight: 2.2 },
  ],
  Bills: [
    { term: "bill", weight: 2.4 },
    { term: "utility", weight: 2.5 },
    { term: "utilities", weight: 2.5 },
    { term: "electricity", weight: 2.5 },
    { term: "electric", weight: 2.3 },
    { term: "water bill", weight: 2.5 },
    { term: "internet", weight: 2.4 },
    { term: "broadband", weight: 2.4 },
    { term: "fiber", weight: 2.1 },
    { term: "phone bill", weight: 2.5 },
    { term: "mobile plan", weight: 2.4 },
    { term: "wireless", weight: 2.1 },
    { term: "rent", weight: 2.5 },
    { term: "mortgage", weight: 2.5 },
    { term: "insurance", weight: 2.4 },
    { term: "heating", weight: 2.2 },
    { term: "sewer", weight: 2.2 },
    { term: "trash", weight: 2.0 },
    { term: "hoa", weight: 2.3 },
    { term: "telecom", weight: 2.3 },
    { term: "cable", weight: 2.1 },
    { term: "cloud backup", weight: 2.3 },
    { term: "power bill", weight: 2.5 },
    { term: "gas bill", weight: 2.5 },
    { term: "verizon", weight: 2.3 },
    { term: "comcast", weight: 2.3 },
    { term: "xfinity", weight: 2.3 },
    { term: "invoice", weight: 2.0 },
  ],
  Other: [
    { term: "donation", weight: 2.4 },
    { term: "charity", weight: 2.4 },
    { term: "postage", weight: 2.4 },
    { term: "shipping", weight: 2.1 },
    { term: "courier", weight: 2.2 },
    { term: "notary", weight: 2.4 },
    { term: "passport", weight: 2.4 },
    { term: "visa", weight: 2.1 },
    { term: "domain", weight: 2.3 },
    { term: "renewal", weight: 2.0 },
    { term: "stationery", weight: 2.3 },
    { term: "office supply", weight: 2.4 },
    { term: "tuition", weight: 2.3 },
    { term: "course", weight: 2.1 },
    { term: "textbook", weight: 2.1 },
    { term: "copay", weight: 2.3 },
    { term: "pharmacy", weight: 2.2 },
    { term: "dental", weight: 2.3 },
    { term: "clinic", weight: 2.2 },
    { term: "veterinary", weight: 2.3 },
    { term: "haircut", weight: 2.3 },
    { term: "barber", weight: 2.3 },
    { term: "laundry", weight: 2.2 },
    { term: "dry cleaning", weight: 2.4 },
    { term: "bank fee", weight: 2.4 },
    { term: "membership", weight: 1.9 },
    { term: "license", weight: 2.1 },
    { term: "tax prep", weight: 2.4 },
  ],
};

function buildCompiledPriorTables(): {
  normalizedPriors: ReadonlyMap<string, ReadonlyMap<ExpenseCategory, number>>;
  curatedPhrases: ReadonlySet<string>;
} {
  const normalizedPriors = new Map<string, Map<ExpenseCategory, number>>();
  const curatedPhrases = new Set<string>();

  for (const category of EXPENSE_CATEGORIES) {
    for (const entry of COLD_START_PRIORS[category]) {
      const normalized = normalizePriorTerm(entry.term);
      if (normalized.length === 0) {
        continue;
      }
      if (normalized.includes("_")) {
        curatedPhrases.add(normalized);
      }

      let categoryMap = normalizedPriors.get(normalized);
      if (!categoryMap) {
        categoryMap = new Map<ExpenseCategory, number>();
        normalizedPriors.set(normalized, categoryMap);
      }
      // Keep the highest explicit weight if two inflected spellings normalize to the same token
      // (e.g. "groceries" and "grocery", "utility" and "utilities") to avoid unintentional doubling.
      const existing = categoryMap.get(category) ?? 0;
      if (entry.weight > existing) {
        categoryMap.set(category, entry.weight);
      }
    }
  }

  return {
    normalizedPriors,
    curatedPhrases,
  };
}

const COMPILED_PRIORS = buildCompiledPriorTables();

export const NORMALIZED_PRIOR_WEIGHTS: ReadonlyMap<
  string,
  ReadonlyMap<ExpenseCategory, number>
> = COMPILED_PRIORS.normalizedPriors;

export const CURATED_PHRASES: ReadonlySet<string> = COMPILED_PRIORS.curatedPhrases;
