import { Expense, ExpenseCategory } from "@/types/expense";

export interface LabeledEvalExpense {
  readonly expense: Expense;
  readonly slice:
    | "common"
    | "personal_repeat"
    | "personal_partial"
    | "ambiguous_abstain";
  /** Optional custom merchant identifier used by the automated dev/holdout disjointness guard. */
  readonly customMerchant?: string;
}

interface RawDevItem {
  readonly dayOffset: number;
  readonly amount: number;
  readonly category: ExpenseCategory;
  readonly description: string;
  readonly slice: LabeledEvalExpense["slice"];
  readonly customMerchant?: string;
}

function isoDateFromOffset(baseIso: string, dayOffset: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dayOffset));
  const year = String(dt.getUTCFullYear()).padStart(4, "0");
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Development / tuning corpus (132 chronological items, strictly disjoint from holdout).
 * Used ONLY to verify cold-start priors and tune (lambda_prior, mu, MIN_LOG_ODDS_MARGIN).
 */
const RAW_DEV_ITEMS: readonly RawDevItem[] = [
  // Common cold-start everyday items across all 6 categories
  { dayOffset: 0, amount: 6.5, category: "Food", description: "Morning coffee at cafe", slice: "common" },
  { dayOffset: 1, amount: 78.4, category: "Food", description: "Weekly groceries at supermarket", slice: "common" },
  { dayOffset: 2, amount: 24.0, category: "Transportation", description: "Uber ride downtown", slice: "common" },
  { dayOffset: 3, amount: 118.0, category: "Bills", description: "Fiber internet monthly bill", slice: "common" },
  { dayOffset: 4, amount: 15.99, category: "Entertainment", description: "Netflix streaming plan", slice: "common" },
  { dayOffset: 5, amount: 48.0, category: "Shopping", description: "Running shoes order", slice: "common" },
  { dayOffset: 6, amount: 35.0, category: "Other", description: "Haircut at local barber", slice: "common" },

  // Seed personal out-of-lexicon merchants (first occurrences)
  { dayOffset: 7, amount: 14.25, category: "Food", description: "Kestrel Roasters", slice: "personal_repeat", customMerchant: "kestrel roasters" },
  { dayOffset: 8, amount: 19.5, category: "Food", description: "Noodlebar Haru", slice: "personal_repeat", customMerchant: "noodlebar haru" },
  { dayOffset: 9, amount: 42.0, category: "Transportation", description: "Baylink Shuttle", slice: "personal_repeat", customMerchant: "baylink shuttle" },
  { dayOffset: 10, amount: 28.0, category: "Entertainment", description: "Rialto Playhouse", slice: "personal_repeat", customMerchant: "rialto playhouse" },
  { dayOffset: 11, amount: 64.0, category: "Shopping", description: "Loomcraft Goods", slice: "personal_repeat", customMerchant: "loomcraft goods" },
  { dayOffset: 12, amount: 89.0, category: "Bills", description: "Gridline Municipal", slice: "personal_repeat", customMerchant: "gridline municipal" },
  { dayOffset: 13, amount: 55.0, category: "Other", description: "Dr Patel Clinic", slice: "personal_repeat", customMerchant: "dr patel" },

  // Common everyday mix
  { dayOffset: 14, amount: 46.2, category: "Transportation", description: "Gas station fill up", slice: "common" },
  { dayOffset: 15, amount: 18.0, category: "Food", description: "Quick lunch sandwich", slice: "common" },
  { dayOffset: 16, amount: 92.5, category: "Bills", description: "Electricity utility payment", slice: "common" },
  { dayOffset: 17, amount: 32.0, category: "Entertainment", description: "Cinema movie tickets", slice: "common" },
  { dayOffset: 18, amount: 54.99, category: "Shopping", description: "Wireless headphones purchase", slice: "common" },
  { dayOffset: 19, amount: 16.5, category: "Other", description: "USPS postage stamps", slice: "common" },

  // Exact repeats + store reference numbers (Tier 1 1-shot test)
  { dayOffset: 20, amount: 12.8, category: "Food", description: "Kestrel Roasters #14", slice: "personal_repeat", customMerchant: "kestrel roasters" },
  { dayOffset: 21, amount: 21.0, category: "Food", description: "Noodlebar Haru #02", slice: "personal_repeat", customMerchant: "noodlebar haru" },
  { dayOffset: 22, amount: 42.0, category: "Transportation", description: "Baylink Shuttle 09", slice: "personal_repeat", customMerchant: "baylink shuttle" },
  { dayOffset: 23, amount: 30.0, category: "Entertainment", description: "Rialto Playhouse", slice: "personal_repeat", customMerchant: "rialto playhouse" },
  { dayOffset: 24, amount: 71.2, category: "Shopping", description: "Loomcraft Goods #301", slice: "personal_repeat", customMerchant: "loomcraft goods" },
  { dayOffset: 25, amount: 91.5, category: "Bills", description: "Gridline Municipal", slice: "personal_repeat", customMerchant: "gridline municipal" },
  { dayOffset: 26, amount: 60.0, category: "Other", description: "Dr Patel Clinic", slice: "personal_repeat", customMerchant: "dr patel" },

  // Partial-overlap personal descriptions (tests Tier 2 NB learning over Tier 1-only!)
  { dayOffset: 27, amount: 16.0, category: "Food", description: "Kestrel morning pastry", slice: "personal_partial", customMerchant: "kestrel roasters" },
  { dayOffset: 28, amount: 24.5, category: "Food", description: "Haru spicy ramen", slice: "personal_partial", customMerchant: "noodlebar haru" },
  { dayOffset: 29, amount: 39.0, category: "Transportation", description: "Baylink weekday pass", slice: "personal_partial", customMerchant: "baylink shuttle" },
  { dayOffset: 30, amount: 36.0, category: "Entertainment", description: "Rialto matinee", slice: "personal_partial", customMerchant: "rialto playhouse" },
  { dayOffset: 31, amount: 45.0, category: "Shopping", description: "Loomcraft linen throw", slice: "personal_partial", customMerchant: "loomcraft goods" },
  { dayOffset: 32, amount: 93.0, category: "Bills", description: "Gridline winter surcharge", slice: "personal_partial", customMerchant: "gridline municipal" },
  { dayOffset: 33, amount: 40.0, category: "Other", description: "Dr Patel followup", slice: "personal_partial", customMerchant: "dr patel" },

  // Second set of personal merchants + common items
  { dayOffset: 34, amount: 11.99, category: "Entertainment", description: "Spotify music subscription", slice: "common" },
  { dayOffset: 35, amount: 85.0, category: "Food", description: "Trader Joe's #412", slice: "common" },
  { dayOffset: 36, amount: 14.5, category: "Transportation", description: "Metro transit reload", slice: "common" },
  { dayOffset: 37, amount: 68.0, category: "Bills", description: "Verizon phone bill", slice: "common" },
  { dayOffset: 38, amount: 79.0, category: "Shopping", description: "Winter jacket order", slice: "common" },
  { dayOffset: 39, amount: 25.0, category: "Other", description: "Charity donation receipt", slice: "common" },

  { dayOffset: 40, amount: 17.4, category: "Food", description: "Solstice Taqueria", slice: "personal_repeat", customMerchant: "solstice taqueria" },
  { dayOffset: 41, amount: 19.0, category: "Transportation", description: "Redline Garage", slice: "personal_repeat", customMerchant: "redline garage" },
  { dayOffset: 42, amount: 22.0, category: "Entertainment", description: "Pixelvault Club", slice: "personal_repeat", customMerchant: "pixelvault club" },
  { dayOffset: 43, amount: 53.0, category: "Shopping", description: "Nordic Timber Co", slice: "personal_repeat", customMerchant: "nordic timber" },
  { dayOffset: 44, amount: 74.0, category: "Bills", description: "Clearwater Telecom", slice: "personal_repeat", customMerchant: "clearwater telecom" },
  { dayOffset: 45, amount: 31.0, category: "Other", description: "Greenleaf Laundry", slice: "personal_repeat", customMerchant: "greenleaf laundry" },

  // More common expenses
  { dayOffset: 46, amount: 29.5, category: "Food", description: "Pizza dinner delivery", slice: "common" },
  { dayOffset: 47, amount: 18.75, category: "Transportation", description: "Lyft trip to station", slice: "common" },
  { dayOffset: 48, amount: 130.0, category: "Bills", description: "Monthly rent utilities", slice: "common" },
  { dayOffset: 49, amount: 44.0, category: "Entertainment", description: "Concert tickets downtown", slice: "common" },
  { dayOffset: 50, amount: 34.0, category: "Shopping", description: "Desk lamp and charger", slice: "common" },
  { dayOffset: 51, amount: 45.0, category: "Other", description: "Annual domain renewal", slice: "common" },

  // Repeats & partials for second personal batch
  { dayOffset: 52, amount: 15.8, category: "Food", description: "Solstice Taqueria #08", slice: "personal_repeat", customMerchant: "solstice taqueria" },
  { dayOffset: 53, amount: 21.0, category: "Transportation", description: "Redline Garage 4", slice: "personal_repeat", customMerchant: "redline garage" },
  { dayOffset: 54, amount: 24.0, category: "Entertainment", description: "Pixelvault Club", slice: "personal_repeat", customMerchant: "pixelvault club" },
  { dayOffset: 55, amount: 61.5, category: "Shopping", description: "Nordic Timber Co", slice: "personal_repeat", customMerchant: "nordic timber" },
  { dayOffset: 56, amount: 74.0, category: "Bills", description: "Clearwater Telecom", slice: "personal_repeat", customMerchant: "clearwater telecom" },
  { dayOffset: 57, amount: 29.0, category: "Other", description: "Greenleaf Laundry", slice: "personal_repeat", customMerchant: "greenleaf laundry" },

  { dayOffset: 58, amount: 19.2, category: "Food", description: "Solstice carne asada", slice: "personal_partial", customMerchant: "solstice taqueria" },
  { dayOffset: 59, amount: 25.0, category: "Transportation", description: "Redline evening spot", slice: "personal_partial", customMerchant: "redline garage" },
  { dayOffset: 60, amount: 18.0, category: "Entertainment", description: "Pixelvault tournament", slice: "personal_partial", customMerchant: "pixelvault club" },
  { dayOffset: 61, amount: 88.0, category: "Shopping", description: "Nordic oak shelf", slice: "personal_partial", customMerchant: "nordic timber" },
  { dayOffset: 62, amount: 76.0, category: "Bills", description: "Clearwater autopay", slice: "personal_partial", customMerchant: "clearwater telecom" },
  { dayOffset: 63, amount: 34.0, category: "Other", description: "Greenleaf press service", slice: "personal_partial", customMerchant: "greenleaf laundry" },

  // Second half (mature stream: items 64..131)
  { dayOffset: 64, amount: 94.1, category: "Food", description: "Whole Foods pantry restock", slice: "common" },
  { dayOffset: 65, amount: 12.0, category: "Transportation", description: "Airport parking fee", slice: "common" },
  { dayOffset: 66, amount: 52.0, category: "Entertainment", description: "Bowling night with friends", slice: "common" },
  { dayOffset: 67, amount: 65.0, category: "Shopping", description: "Cotton hoodie and socks", slice: "common" },
  { dayOffset: 68, amount: 112.0, category: "Bills", description: "Water bill quarterly", slice: "common" },
  { dayOffset: 69, amount: 22.0, category: "Other", description: "Pharmacy prescription copay", slice: "common" },

  { dayOffset: 70, amount: 13.5, category: "Food", description: "Kestrel Roasters", slice: "personal_repeat", customMerchant: "kestrel roasters" },
  { dayOffset: 71, amount: 20.5, category: "Food", description: "Noodlebar Haru", slice: "personal_repeat", customMerchant: "noodlebar haru" },
  { dayOffset: 72, amount: 42.0, category: "Transportation", description: "Baylink Shuttle", slice: "personal_repeat", customMerchant: "baylink shuttle" },
  { dayOffset: 73, amount: 28.0, category: "Entertainment", description: "Rialto Playhouse", slice: "personal_repeat", customMerchant: "rialto playhouse" },
  { dayOffset: 74, amount: 59.0, category: "Shopping", description: "Loomcraft Goods", slice: "personal_repeat", customMerchant: "loomcraft goods" },
  { dayOffset: 75, amount: 90.0, category: "Bills", description: "Gridline Municipal", slice: "personal_repeat", customMerchant: "gridline municipal" },
  { dayOffset: 76, amount: 55.0, category: "Other", description: "Dr Patel Clinic", slice: "personal_repeat", customMerchant: "dr patel" },

  { dayOffset: 77, amount: 14.9, category: "Food", description: "Kestrel iced brew", slice: "personal_partial", customMerchant: "kestrel roasters" },
  { dayOffset: 78, amount: 23.0, category: "Food", description: "Haru gyoza bowl", slice: "personal_partial", customMerchant: "noodlebar haru" },
  { dayOffset: 79, amount: 44.0, category: "Transportation", description: "Baylink express fare", slice: "personal_partial", customMerchant: "baylink shuttle" },
  { dayOffset: 80, amount: 33.0, category: "Entertainment", description: "Rialto balcony seats", slice: "personal_partial", customMerchant: "rialto playhouse" },
  { dayOffset: 81, amount: 49.0, category: "Shopping", description: "Loomcraft woven rug", slice: "personal_partial", customMerchant: "loomcraft goods" },
  { dayOffset: 82, amount: 94.0, category: "Bills", description: "Gridline meter fee", slice: "personal_partial", customMerchant: "gridline municipal" },
  { dayOffset: 83, amount: 45.0, category: "Other", description: "Dr Patel wellness visit", slice: "personal_partial", customMerchant: "dr patel" },

  { dayOffset: 84, amount: 9.75, category: "Food", description: "Bakery bagel breakfast", slice: "common" },
  { dayOffset: 85, amount: 58.0, category: "Transportation", description: "Chevron fuel fill up", slice: "common" },
  { dayOffset: 86, amount: 17.99, category: "Entertainment", description: "Hulu streaming renewal", slice: "common" },
  { dayOffset: 87, amount: 42.5, category: "Shopping", description: "Mechanical keyboard order", slice: "common" },
  { dayOffset: 88, amount: 145.0, category: "Bills", description: "Home insurance premium", slice: "common" },
  { dayOffset: 89, amount: 18.0, category: "Other", description: "Notary public service", slice: "common" },

  { dayOffset: 90, amount: 16.5, category: "Food", description: "Solstice Taqueria", slice: "personal_repeat", customMerchant: "solstice taqueria" },
  { dayOffset: 91, amount: 20.0, category: "Transportation", description: "Redline Garage", slice: "personal_repeat", customMerchant: "redline garage" },
  { dayOffset: 92, amount: 22.0, category: "Entertainment", description: "Pixelvault Club", slice: "personal_repeat", customMerchant: "pixelvault club" },
  { dayOffset: 93, amount: 72.0, category: "Shopping", description: "Nordic Timber Co", slice: "personal_repeat", customMerchant: "nordic timber" },
  { dayOffset: 94, amount: 74.0, category: "Bills", description: "Clearwater Telecom", slice: "personal_repeat", customMerchant: "clearwater telecom" },
  { dayOffset: 95, amount: 30.0, category: "Other", description: "Greenleaf Laundry", slice: "personal_repeat", customMerchant: "greenleaf laundry" },

  { dayOffset: 96, amount: 18.4, category: "Food", description: "Solstice burrito platter", slice: "personal_partial", customMerchant: "solstice taqueria" },
  { dayOffset: 97, amount: 22.0, category: "Transportation", description: "Redline overnight bay", slice: "personal_partial", customMerchant: "redline garage" },
  { dayOffset: 98, amount: 26.0, category: "Entertainment", description: "Pixelvault weekend league", slice: "personal_partial", customMerchant: "pixelvault club" },
  { dayOffset: 99, amount: 64.0, category: "Shopping", description: "Nordic birch stool", slice: "personal_partial", customMerchant: "nordic timber" },
  { dayOffset: 100, amount: 75.5, category: "Bills", description: "Clearwater router lease", slice: "personal_partial", customMerchant: "clearwater telecom" },
  { dayOffset: 101, amount: 27.0, category: "Other", description: "Greenleaf coat cleaning", slice: "personal_partial", customMerchant: "greenleaf laundry" },

  { dayOffset: 102, amount: 31.0, category: "Food", description: "Sushi restaurant dinner", slice: "common" },
  { dayOffset: 103, amount: 16.0, category: "Transportation", description: "Car wash and vacuum", slice: "common" },
  { dayOffset: 104, amount: 24.0, category: "Entertainment", description: "Museum exhibition admission", slice: "common" },
  { dayOffset: 105, amount: 38.0, category: "Shopping", description: "Skincare cosmetics refill", slice: "common" },
  { dayOffset: 106, amount: 84.0, category: "Bills", description: "Comcast broadband bill", slice: "common" },
  { dayOffset: 107, amount: 95.0, category: "Other", description: "Dental clinic checkup", slice: "common" },

  { dayOffset: 108, amount: 15.2, category: "Food", description: "Kestrel Roasters #14", slice: "personal_repeat", customMerchant: "kestrel roasters" },
  { dayOffset: 109, amount: 22.4, category: "Food", description: "Noodlebar Haru", slice: "personal_repeat", customMerchant: "noodlebar haru" },
  { dayOffset: 110, amount: 42.0, category: "Transportation", description: "Baylink Shuttle", slice: "personal_repeat", customMerchant: "baylink shuttle" },
  { dayOffset: 111, amount: 29.0, category: "Entertainment", description: "Rialto Playhouse", slice: "personal_repeat", customMerchant: "rialto playhouse" },
  { dayOffset: 112, amount: 66.0, category: "Shopping", description: "Loomcraft Goods", slice: "personal_repeat", customMerchant: "loomcraft goods" },
  { dayOffset: 113, amount: 92.0, category: "Bills", description: "Gridline Municipal", slice: "personal_repeat", customMerchant: "gridline municipal" },
  { dayOffset: 114, amount: 58.0, category: "Other", description: "Dr Patel Clinic", slice: "personal_repeat", customMerchant: "dr patel" },

  { dayOffset: 115, amount: 7.2, category: "Food", description: "Starbucks iced latte", slice: "common" },
  { dayOffset: 116, amount: 62.0, category: "Transportation", description: "Auto repair oil change", slice: "common" },
  { dayOffset: 117, amount: 19.5, category: "Entertainment", description: "Comedy club show", slice: "common" },
  { dayOffset: 118, amount: 57.0, category: "Shopping", description: "Canvas backpack purchase", slice: "common" },
  { dayOffset: 119, amount: 105.0, category: "Bills", description: "Monthly heating gas bill", slice: "common" },
  { dayOffset: 120, amount: 42.0, category: "Other", description: "Office supplies stationery", slice: "common" },

  { dayOffset: 121, amount: 15.0, category: "Food", description: "Kestrel single origin", slice: "personal_partial", customMerchant: "kestrel roasters" },
  { dayOffset: 122, amount: 21.0, category: "Food", description: "Haru matcha mochi", slice: "personal_partial", customMerchant: "noodlebar haru" },
  { dayOffset: 123, amount: 41.0, category: "Transportation", description: "Baylink commuter card", slice: "personal_partial", customMerchant: "baylink shuttle" },
  { dayOffset: 124, amount: 31.0, category: "Entertainment", description: "Rialto jazz showcase", slice: "personal_partial", customMerchant: "rialto playhouse" },
  { dayOffset: 125, amount: 52.0, category: "Shopping", description: "Loomcraft ceramic mug", slice: "personal_partial", customMerchant: "loomcraft goods" },
  { dayOffset: 126, amount: 91.0, category: "Bills", description: "Gridline storm levy", slice: "personal_partial", customMerchant: "gridline municipal" },
  { dayOffset: 127, amount: 48.0, category: "Other", description: "Dr Patel lab panel", slice: "personal_partial", customMerchant: "dr patel" },

  { dayOffset: 128, amount: 27.5, category: "Food", description: "Chipotle takeout dinner", slice: "common" },
  { dayOffset: 129, amount: 14.0, category: "Transportation", description: "Highway bridge toll", slice: "common" },
  { dayOffset: 130, amount: 49.0, category: "Shopping", description: "Kitchenware skillet set", slice: "common" },
  { dayOffset: 131, amount: 20.0, category: "Other", description: "Dry cleaning suit", slice: "common" },
];

const DEV_BASE_DATE = "2026-01-01";

export const CATEGORIZATION_DEV_FIXTURE: readonly LabeledEvalExpense[] =
  RAW_DEV_ITEMS.map((item, idx) => {
    const date = isoDateFromOffset(DEV_BASE_DATE, item.dayOffset);
    const timestamp = `${date}T12:${String(idx % 60).padStart(2, "0")}:00.000Z`;
    return {
      slice: item.slice,
      customMerchant: item.customMerchant,
      expense: {
        id: `dev-${String(idx + 1).padStart(3, "0")}`,
        date,
        amount: item.amount,
        category: item.category,
        description: item.description,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    };
  });
