import { Expense, ExpenseCategory } from "@/types/expense";
import { LabeledEvalExpense } from "./categorization-dev";

interface RawHoldoutItem {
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
 * FROZEN Held-Out Evaluation Corpus (192 chronological items + dedicated adversarial slices).
 * Strictly disjoint from categorization-dev.ts:
 *   - ZERO overlapping custom merchant names
 *   - ZERO overlapping exact descriptions
 * MUST NOT be inspected to cherry-pick keywords into src/lib/categorization/priors.ts.
 */
const RAW_HOLDOUT_ITEMS: readonly RawHoldoutItem[] = [
  // Early stream: common everyday items (distinct phrasings from dev) across all 6 categories
  { dayOffset: 0, amount: 11.2, category: "Food", description: "Artisan espresso and croissant", slice: "common" },
  { dayOffset: 1, amount: 64.8, category: "Food", description: "Fresh produce market run", slice: "common" },
  { dayOffset: 2, amount: 31.5, category: "Transportation", description: "Subway pass monthly topup", slice: "common" },
  { dayOffset: 3, amount: 124.0, category: "Bills", description: "Xfinity home broadband statement", slice: "common" },
  { dayOffset: 4, amount: 14.99, category: "Entertainment", description: "Disney streaming bundle", slice: "common" },
  { dayOffset: 5, amount: 88.0, category: "Shopping", description: "Denim jeans and button shirt", slice: "common" },
  { dayOffset: 6, amount: 65.0, category: "Other", description: "Veterinary checkup fee", slice: "common" },

  // First occurrences of holdout-only custom/local merchants (strictly disjoint from dev;
  // some realistic business names naturally include generic domain words such as Bakery/Dental/Transit)
  { dayOffset: 7, amount: 13.4, category: "Food", description: "Alder & Oat", slice: "personal_repeat", customMerchant: "alder oat" },
  { dayOffset: 8, amount: 22.8, category: "Food", description: "Marigold Dumpling", slice: "personal_repeat", customMerchant: "marigold dumpling" },
  { dayOffset: 9, amount: 18.5, category: "Transportation", description: "Crestline Ferries", slice: "personal_repeat", customMerchant: "crestline ferries" },
  { dayOffset: 10, amount: 34.0, category: "Entertainment", description: "Starlight Amphitheater", slice: "personal_repeat", customMerchant: "starlight amphitheater" },
  { dayOffset: 11, amount: 72.0, category: "Shopping", description: "Copperfield Outfitters", slice: "personal_repeat", customMerchant: "copperfield outfitters" },
  { dayOffset: 12, amount: 98.0, category: "Bills", description: "Cascade Hydro Co", slice: "personal_repeat", customMerchant: "cascade hydro" },
  { dayOffset: 13, amount: 50.0, category: "Other", description: "Oakridge Notary", slice: "personal_repeat", customMerchant: "oakridge notary" },

  // Common everyday mix
  { dayOffset: 14, amount: 44.0, category: "Transportation", description: "Downtown parking deck", slice: "common" },
  { dayOffset: 15, amount: 26.5, category: "Food", description: "Neighborhood burger bistro", slice: "common" },
  { dayOffset: 16, amount: 162.0, category: "Bills", description: "Electric power bill autopay", slice: "common" },
  { dayOffset: 17, amount: 41.0, category: "Entertainment", description: "Indie theatre evening tickets", slice: "common" },
  { dayOffset: 18, amount: 59.0, category: "Shopping", description: "Sneakers clearance order", slice: "common" },
  { dayOffset: 19, amount: 29.0, category: "Other", description: "Courier parcel shipping", slice: "common" },

  // Exact repeats (with store tags/numbers)
  { dayOffset: 20, amount: 14.1, category: "Food", description: "Alder & Oat #22", slice: "personal_repeat", customMerchant: "alder oat" },
  { dayOffset: 21, amount: 24.0, category: "Food", description: "Marigold Dumpling 05", slice: "personal_repeat", customMerchant: "marigold dumpling" },
  { dayOffset: 22, amount: 18.5, category: "Transportation", description: "Crestline Ferries #03", slice: "personal_repeat", customMerchant: "crestline ferries" },
  { dayOffset: 23, amount: 36.0, category: "Entertainment", description: "Starlight Amphitheater", slice: "personal_repeat", customMerchant: "starlight amphitheater" },
  { dayOffset: 24, amount: 68.5, category: "Shopping", description: "Copperfield Outfitters #77", slice: "personal_repeat", customMerchant: "copperfield outfitters" },
  { dayOffset: 25, amount: 99.5, category: "Bills", description: "Cascade Hydro Co", slice: "personal_repeat", customMerchant: "cascade hydro" },
  { dayOffset: 26, amount: 50.0, category: "Other", description: "Oakridge Notary", slice: "personal_repeat", customMerchant: "oakridge notary" },

  // Partial-overlap holdout descriptions (no prior keyword overlap, relies on Tier 2 NB learning)
  { dayOffset: 27, amount: 11.8, category: "Food", description: "Alder sourdough toast", slice: "personal_partial", customMerchant: "alder oat" },
  { dayOffset: 28, amount: 26.2, category: "Food", description: "Marigold scallion pancake", slice: "personal_partial", customMerchant: "marigold dumpling" },
  { dayOffset: 29, amount: 21.0, category: "Transportation", description: "Crestline deck boarding", slice: "personal_partial", customMerchant: "crestline ferries" },
  { dayOffset: 30, amount: 42.0, category: "Entertainment", description: "Starlight lawn seating", slice: "personal_partial", customMerchant: "starlight amphitheater" },
  { dayOffset: 31, amount: 54.0, category: "Shopping", description: "Copperfield wool beanie", slice: "personal_partial", customMerchant: "copperfield outfitters" },
  { dayOffset: 32, amount: 102.0, category: "Bills", description: "Cascade reservoir assessment", slice: "personal_partial", customMerchant: "cascade hydro" },
  { dayOffset: 33, amount: 35.0, category: "Other", description: "Oakridge apostille stamp", slice: "personal_partial", customMerchant: "oakridge notary" },

  // Second wave of holdout-only custom merchants
  { dayOffset: 34, amount: 16.5, category: "Food", description: "Saffron Hearth", slice: "personal_repeat", customMerchant: "saffron hearth" },
  { dayOffset: 35, amount: 28.0, category: "Transportation", description: "Westgate Valet", slice: "personal_repeat", customMerchant: "westgate valet" },
  { dayOffset: 36, amount: 25.0, category: "Entertainment", description: "Velvet Vinyl Lounge", slice: "personal_repeat", customMerchant: "velvet vinyl" },
  { dayOffset: 37, amount: 47.0, category: "Shopping", description: "Bramble Ceramics", slice: "personal_repeat", customMerchant: "bramble ceramics" },
  { dayOffset: 38, amount: 62.0, category: "Bills", description: "Summit Fiberlink", slice: "personal_repeat", customMerchant: "summit fiberlink" },
  { dayOffset: 39, amount: 80.0, category: "Other", description: "Harborview Dental", slice: "personal_repeat", customMerchant: "harborview dental" },

  // Common everyday items
  { dayOffset: 40, amount: 48.2, category: "Transportation", description: "Shell highway fuel stop", slice: "common" },
  { dayOffset: 41, amount: 91.0, category: "Food", description: "Supermarket weekly staples", slice: "common" },
  { dayOffset: 42, amount: 115.0, category: "Bills", description: "Wireless mobile plan autopay", slice: "common" },
  { dayOffset: 43, amount: 22.0, category: "Entertainment", description: "Arcade tokens and games", slice: "common" },
  { dayOffset: 44, amount: 129.0, category: "Shopping", description: "Living room furniture accent", slice: "common" },
  { dayOffset: 45, amount: 120.0, category: "Other", description: "Passport renewal application", slice: "common" },

  // Repeats & partials for second custom wave
  { dayOffset: 46, amount: 18.0, category: "Food", description: "Saffron Hearth #09", slice: "personal_repeat", customMerchant: "saffron hearth" },
  { dayOffset: 47, amount: 28.0, category: "Transportation", description: "Westgate Valet 12", slice: "personal_repeat", customMerchant: "westgate valet" },
  { dayOffset: 48, amount: 27.5, category: "Entertainment", description: "Velvet Vinyl Lounge", slice: "personal_repeat", customMerchant: "velvet vinyl" },
  { dayOffset: 49, amount: 52.0, category: "Shopping", description: "Bramble Ceramics #4", slice: "personal_repeat", customMerchant: "bramble ceramics" },
  { dayOffset: 50, amount: 62.0, category: "Bills", description: "Summit Fiberlink", slice: "personal_repeat", customMerchant: "summit fiberlink" },
  { dayOffset: 51, amount: 80.0, category: "Other", description: "Harborview Dental", slice: "personal_repeat", customMerchant: "harborview dental" },

  { dayOffset: 52, amount: 21.5, category: "Food", description: "Saffron flatbread platter", slice: "personal_partial", customMerchant: "saffron hearth" },
  { dayOffset: 53, amount: 30.0, category: "Transportation", description: "Westgate evening pickup", slice: "personal_partial", customMerchant: "westgate valet" },
  { dayOffset: 54, amount: 29.0, category: "Entertainment", description: "Velvet acoustic set", slice: "personal_partial", customMerchant: "velvet vinyl" },
  { dayOffset: 55, amount: 44.0, category: "Shopping", description: "Bramble stoneware pitcher", slice: "personal_partial", customMerchant: "bramble ceramics" },
  { dayOffset: 56, amount: 64.0, category: "Bills", description: "Summit modem surcharge", slice: "personal_partial", customMerchant: "summit fiberlink" },
  { dayOffset: 57, amount: 95.0, category: "Other", description: "Harborview fluoride polish", slice: "personal_partial", customMerchant: "harborview dental" },

  // Third custom wave (broadening out-of-lexicon coverage)
  { dayOffset: 58, amount: 15.2, category: "Food", description: "Juniper Bakery", slice: "personal_repeat", customMerchant: "juniper bakery" },
  { dayOffset: 59, amount: 37.0, category: "Transportation", description: "Ironbridge Transit", slice: "personal_repeat", customMerchant: "ironbridge transit" },
  { dayOffset: 60, amount: 45.0, category: "Entertainment", description: "Silverline Cinemas", slice: "personal_repeat", customMerchant: "silverline cinemas" },
  { dayOffset: 61, amount: 82.0, category: "Shopping", description: "Hearthstone Home", slice: "personal_repeat", customMerchant: "hearthstone home" },
  { dayOffset: 62, amount: 138.0, category: "Bills", description: "Meridian Energy", slice: "personal_repeat", customMerchant: "meridian energy" },
  { dayOffset: 63, amount: 42.0, category: "Other", description: "Beacon Tailors", slice: "personal_repeat", customMerchant: "beacon tailors" },

  // Common everyday items
  { dayOffset: 64, amount: 14.5, category: "Food", description: "Diner breakfast pancakes", slice: "common" },
  { dayOffset: 65, amount: 75.0, category: "Transportation", description: "Mechanic tire rotation", slice: "common" },
  { dayOffset: 66, amount: 30.0, category: "Entertainment", description: "Karaoke room night", slice: "common" },
  { dayOffset: 67, amount: 39.0, category: "Shopping", description: "Boutique summer dress", slice: "common" },
  { dayOffset: 68, amount: 210.0, category: "Bills", description: "Quarterly HOA dues", slice: "common" },
  { dayOffset: 69, amount: 150.0, category: "Other", description: "Online course tuition", slice: "common" },

  // Repeats + partials for third wave
  { dayOffset: 70, amount: 12.8, category: "Food", description: "Juniper Bakery #06", slice: "personal_repeat", customMerchant: "juniper bakery" },
  { dayOffset: 71, amount: 37.0, category: "Transportation", description: "Ironbridge Transit 2", slice: "personal_repeat", customMerchant: "ironbridge transit" },
  { dayOffset: 72, amount: 45.0, category: "Entertainment", description: "Silverline Cinemas", slice: "personal_repeat", customMerchant: "silverline cinemas" },
  { dayOffset: 73, amount: 76.0, category: "Shopping", description: "Hearthstone Home", slice: "personal_repeat", customMerchant: "hearthstone home" },
  { dayOffset: 74, amount: 141.0, category: "Bills", description: "Meridian Energy", slice: "personal_repeat", customMerchant: "meridian energy" },
  { dayOffset: 75, amount: 38.0, category: "Other", description: "Beacon Tailors", slice: "personal_repeat", customMerchant: "beacon tailors" },

  { dayOffset: 76, amount: 14.0, category: "Food", description: "Juniper cardamom bun", slice: "personal_partial", customMerchant: "juniper bakery" },
  { dayOffset: 77, amount: 39.0, category: "Transportation", description: "Ironbridge rail voucher", slice: "personal_partial", customMerchant: "ironbridge transit" },
  { dayOffset: 78, amount: 32.0, category: "Entertainment", description: "Silverline imax feature", slice: "personal_partial", customMerchant: "silverline cinemas" },
  { dayOffset: 79, amount: 91.0, category: "Shopping", description: "Hearthstone quilted duvet", slice: "personal_partial", customMerchant: "hearthstone home" },
  { dayOffset: 80, amount: 144.0, category: "Bills", description: "Meridian peak adjustment", slice: "personal_partial", customMerchant: "meridian energy" },
  { dayOffset: 81, amount: 46.0, category: "Other", description: "Beacon sleeve alteration", slice: "personal_partial", customMerchant: "beacon tailors" },

  // Multi-purpose ambiguous merchant history seeded into stream
  { dayOffset: 82, amount: 40.0, category: "Food", description: "Venmo", slice: "ambiguous_abstain" },
  { dayOffset: 83, amount: 40.0, category: "Other", description: "Venmo", slice: "ambiguous_abstain" },
  { dayOffset: 84, amount: 55.0, category: "Food", description: "Target", slice: "ambiguous_abstain" },
  { dayOffset: 85, amount: 55.0, category: "Shopping", description: "Target", slice: "ambiguous_abstain" },

  // Clarified multi-purpose merchant should still classify via Tier 2
  { dayOffset: 86, amount: 62.0, category: "Food", description: "Target groceries haul", slice: "common" },
  { dayOffset: 87, amount: 48.0, category: "Shopping", description: "Target clothing and socks", slice: "common" },

  // Ambiguous bare repeats (model should abstain safely)
  { dayOffset: 88, amount: 35.0, category: "Other", description: "Venmo", slice: "ambiguous_abstain" },
  { dayOffset: 89, amount: 42.0, category: "Shopping", description: "Target", slice: "ambiguous_abstain" },

  // Common everyday items leading into mature second half (index 96..191)
  { dayOffset: 90, amount: 22.0, category: "Food", description: "Neighborhood cafe brunch", slice: "common" },
  { dayOffset: 91, amount: 190.0, category: "Transportation", description: "Regional airline flight", slice: "common" },
  { dayOffset: 92, amount: 38.0, category: "Entertainment", description: "Weekend music festival", slice: "common" },
  { dayOffset: 93, amount: 44.0, category: "Shopping", description: "Hardware toolkit purchase", slice: "common" },
  { dayOffset: 94, amount: 95.0, category: "Bills", description: "Monthly sewer and trash", slice: "common" },
  { dayOffset: 95, amount: 15.0, category: "Other", description: "Monthly bank fee", slice: "common" },

  // ===== MATURE SECOND HALF (items 96..191 — 96 items across all 6 categories) =====
  { dayOffset: 96, amount: 13.8, category: "Food", description: "Alder & Oat", slice: "personal_repeat", customMerchant: "alder oat" },
  { dayOffset: 97, amount: 23.5, category: "Food", description: "Marigold Dumpling", slice: "personal_repeat", customMerchant: "marigold dumpling" },
  { dayOffset: 98, amount: 18.5, category: "Transportation", description: "Crestline Ferries", slice: "personal_repeat", customMerchant: "crestline ferries" },
  { dayOffset: 99, amount: 35.0, category: "Entertainment", description: "Starlight Amphitheater", slice: "personal_repeat", customMerchant: "starlight amphitheater" },
  { dayOffset: 100, amount: 69.0, category: "Shopping", description: "Copperfield Outfitters", slice: "personal_repeat", customMerchant: "copperfield outfitters" },
  { dayOffset: 101, amount: 99.0, category: "Bills", description: "Cascade Hydro Co", slice: "personal_repeat", customMerchant: "cascade hydro" },
  { dayOffset: 102, amount: 50.0, category: "Other", description: "Oakridge Notary", slice: "personal_repeat", customMerchant: "oakridge notary" },

  { dayOffset: 103, amount: 12.5, category: "Food", description: "Alder cinnamon brioche", slice: "personal_partial", customMerchant: "alder oat" },
  { dayOffset: 104, amount: 25.0, category: "Food", description: "Marigold chili wontons", slice: "personal_partial", customMerchant: "marigold dumpling" },
  { dayOffset: 105, amount: 19.0, category: "Transportation", description: "Crestline harbor crossing", slice: "personal_partial", customMerchant: "crestline ferries" },
  { dayOffset: 106, amount: 38.0, category: "Entertainment", description: "Starlight summer encore", slice: "personal_partial", customMerchant: "starlight amphitheater" },
  { dayOffset: 107, amount: 63.0, category: "Shopping", description: "Copperfield flannel overshirt", slice: "personal_partial", customMerchant: "copperfield outfitters" },
  { dayOffset: 108, amount: 101.0, category: "Bills", description: "Cascade pipeline charge", slice: "personal_partial", customMerchant: "cascade hydro" },
  { dayOffset: 109, amount: 45.0, category: "Other", description: "Oakridge affidavit seal", slice: "personal_partial", customMerchant: "oakridge notary" },

  { dayOffset: 110, amount: 17.5, category: "Food", description: "Saffron Hearth", slice: "personal_repeat", customMerchant: "saffron hearth" },
  { dayOffset: 111, amount: 28.0, category: "Transportation", description: "Westgate Valet", slice: "personal_repeat", customMerchant: "westgate valet" },
  { dayOffset: 112, amount: 26.0, category: "Entertainment", description: "Velvet Vinyl Lounge", slice: "personal_repeat", customMerchant: "velvet vinyl" },
  { dayOffset: 113, amount: 54.0, category: "Shopping", description: "Bramble Ceramics", slice: "personal_repeat", customMerchant: "bramble ceramics" },
  { dayOffset: 114, amount: 62.0, category: "Bills", description: "Summit Fiberlink", slice: "personal_repeat", customMerchant: "summit fiberlink" },
  { dayOffset: 115, amount: 82.0, category: "Other", description: "Harborview Dental", slice: "personal_repeat", customMerchant: "harborview dental" },

  { dayOffset: 116, amount: 20.0, category: "Food", description: "Saffron roasted eggplant", slice: "personal_partial", customMerchant: "saffron hearth" },
  { dayOffset: 117, amount: 32.0, category: "Transportation", description: "Westgate garage attendant", slice: "personal_partial", customMerchant: "westgate valet" },
  { dayOffset: 118, amount: 31.0, category: "Entertainment", description: "Velvet late night spin", slice: "personal_partial", customMerchant: "velvet vinyl" },
  { dayOffset: 119, amount: 48.0, category: "Shopping", description: "Bramble glazed bowl", slice: "personal_partial", customMerchant: "bramble ceramics" },
  { dayOffset: 120, amount: 65.0, category: "Bills", description: "Summit static ip renewal", slice: "personal_partial", customMerchant: "summit fiberlink" },
  { dayOffset: 121, amount: 90.0, category: "Other", description: "Harborview x-ray exam", slice: "personal_partial", customMerchant: "harborview dental" },

  { dayOffset: 122, amount: 14.6, category: "Food", description: "Juniper Bakery", slice: "personal_repeat", customMerchant: "juniper bakery" },
  { dayOffset: 123, amount: 37.0, category: "Transportation", description: "Ironbridge Transit", slice: "personal_repeat", customMerchant: "ironbridge transit" },
  { dayOffset: 124, amount: 45.0, category: "Entertainment", description: "Silverline Cinemas", slice: "personal_repeat", customMerchant: "silverline cinemas" },
  { dayOffset: 125, amount: 79.0, category: "Shopping", description: "Hearthstone Home", slice: "personal_repeat", customMerchant: "hearthstone home" },
  { dayOffset: 126, amount: 140.0, category: "Bills", description: "Meridian Energy", slice: "personal_repeat", customMerchant: "meridian energy" },
  { dayOffset: 127, amount: 40.0, category: "Other", description: "Beacon Tailors", slice: "personal_repeat", customMerchant: "beacon tailors" },

  { dayOffset: 128, amount: 13.0, category: "Food", description: "Juniper rye loaf", slice: "personal_partial", customMerchant: "juniper bakery" },
  { dayOffset: 129, amount: 41.0, category: "Transportation", description: "Ironbridge commuter bundle", slice: "personal_partial", customMerchant: "ironbridge transit" },
  { dayOffset: 130, amount: 36.0, category: "Entertainment", description: "Silverline director screening", slice: "personal_partial", customMerchant: "silverline cinemas" },
  { dayOffset: 131, amount: 84.0, category: "Shopping", description: "Hearthstone waffle blanket", slice: "personal_partial", customMerchant: "hearthstone home" },
  { dayOffset: 132, amount: 146.0, category: "Bills", description: "Meridian grid delivery", slice: "personal_partial", customMerchant: "meridian energy" },
  { dayOffset: 133, amount: 44.0, category: "Other", description: "Beacon hem stitching", slice: "personal_partial", customMerchant: "beacon tailors" },

  { dayOffset: 134, amount: 8.5, category: "Food", description: "Morning coffee shop muffin", slice: "common" },
  { dayOffset: 135, amount: 34.0, category: "Transportation", description: "City taxi to airport", slice: "common" },
  { dayOffset: 136, amount: 28.0, category: "Entertainment", description: "Billiards hall table", slice: "common" },
  { dayOffset: 137, amount: 52.0, category: "Shopping", description: "Electronics usb charger", slice: "common" },
  { dayOffset: 138, amount: 1850.0, category: "Bills", description: "Apartment mortgage escrow", slice: "common" },
  { dayOffset: 139, amount: 110.0, category: "Other", description: "Annual tax prep consultation", slice: "common" },

  { dayOffset: 140, amount: 14.2, category: "Food", description: "Alder & Oat #22", slice: "personal_repeat", customMerchant: "alder oat" },
  { dayOffset: 141, amount: 24.5, category: "Food", description: "Marigold Dumpling #05", slice: "personal_repeat", customMerchant: "marigold dumpling" },
  { dayOffset: 142, amount: 18.5, category: "Transportation", description: "Crestline Ferries", slice: "personal_repeat", customMerchant: "crestline ferries" },
  { dayOffset: 143, amount: 37.0, category: "Entertainment", description: "Starlight Amphitheater", slice: "personal_repeat", customMerchant: "starlight amphitheater" },
  { dayOffset: 144, amount: 74.0, category: "Shopping", description: "Copperfield Outfitters", slice: "personal_repeat", customMerchant: "copperfield outfitters" },
  { dayOffset: 145, amount: 100.0, category: "Bills", description: "Cascade Hydro Co", slice: "personal_repeat", customMerchant: "cascade hydro" },
  { dayOffset: 146, amount: 50.0, category: "Other", description: "Oakridge Notary", slice: "personal_repeat", customMerchant: "oakridge notary" },

  { dayOffset: 147, amount: 19.0, category: "Food", description: "Saffron Hearth", slice: "personal_repeat", customMerchant: "saffron hearth" },
  { dayOffset: 148, amount: 28.0, category: "Transportation", description: "Westgate Valet", slice: "personal_repeat", customMerchant: "westgate valet" },
  { dayOffset: 149, amount: 27.0, category: "Entertainment", description: "Velvet Vinyl Lounge", slice: "personal_repeat", customMerchant: "velvet vinyl" },
  { dayOffset: 150, amount: 51.0, category: "Shopping", description: "Bramble Ceramics", slice: "personal_repeat", customMerchant: "bramble ceramics" },
  { dayOffset: 151, amount: 62.0, category: "Bills", description: "Summit Fiberlink", slice: "personal_repeat", customMerchant: "summit fiberlink" },
  { dayOffset: 152, amount: 85.0, category: "Other", description: "Harborview Dental", slice: "personal_repeat", customMerchant: "harborview dental" },

  { dayOffset: 153, amount: 15.0, category: "Food", description: "Juniper Bakery", slice: "personal_repeat", customMerchant: "juniper bakery" },
  { dayOffset: 154, amount: 37.0, category: "Transportation", description: "Ironbridge Transit", slice: "personal_repeat", customMerchant: "ironbridge transit" },
  { dayOffset: 155, amount: 46.0, category: "Entertainment", description: "Silverline Cinemas", slice: "personal_repeat", customMerchant: "silverline cinemas" },
  { dayOffset: 156, amount: 81.0, category: "Shopping", description: "Hearthstone Home", slice: "personal_repeat", customMerchant: "hearthstone home" },
  { dayOffset: 157, amount: 139.0, category: "Bills", description: "Meridian Energy", slice: "personal_repeat", customMerchant: "meridian energy" },
  { dayOffset: 158, amount: 42.0, category: "Other", description: "Beacon Tailors", slice: "personal_repeat", customMerchant: "beacon tailors" },

  { dayOffset: 159, amount: 68.0, category: "Food", description: "Family restaurant dinner", slice: "common" },
  { dayOffset: 160, amount: 21.0, category: "Transportation", description: "Commuter train pass", slice: "common" },
  { dayOffset: 161, amount: 48.0, category: "Entertainment", description: "Amusement park admission", slice: "common" },
  { dayOffset: 162, amount: 33.0, category: "Shopping", description: "Local bookstore novels", slice: "common" },
  { dayOffset: 163, amount: 12.0, category: "Bills", description: "Monthly cloud backup", slice: "common" },
  { dayOffset: 164, amount: 40.0, category: "Other", description: "Driver license renewal", slice: "common" },

  { dayOffset: 165, amount: 12.9, category: "Food", description: "Alder pistachio tart", slice: "personal_partial", customMerchant: "alder oat" },
  { dayOffset: 166, amount: 23.8, category: "Food", description: "Marigold steamed buns", slice: "personal_partial", customMerchant: "marigold dumpling" },
  { dayOffset: 167, amount: 20.0, category: "Transportation", description: "Crestline island shuttle", slice: "personal_partial", customMerchant: "crestline ferries" },
  { dayOffset: 168, amount: 39.0, category: "Entertainment", description: "Starlight symphony night", slice: "personal_partial", customMerchant: "starlight amphitheater" },
  { dayOffset: 169, amount: 67.0, category: "Shopping", description: "Copperfield canvas tote", slice: "personal_partial", customMerchant: "copperfield outfitters" },
  { dayOffset: 170, amount: 103.0, category: "Bills", description: "Cascade winter tariff", slice: "personal_partial", customMerchant: "cascade hydro" },
  { dayOffset: 171, amount: 48.0, category: "Other", description: "Oakridge witness signing", slice: "personal_partial", customMerchant: "oakridge notary" },

  { dayOffset: 172, amount: 22.0, category: "Food", description: "Saffron lentil soup", slice: "personal_partial", customMerchant: "saffron hearth" },
  { dayOffset: 173, amount: 29.0, category: "Transportation", description: "Westgate dropoff voucher", slice: "personal_partial", customMerchant: "westgate valet" },
  { dayOffset: 174, amount: 28.0, category: "Entertainment", description: "Velvet midnight blues", slice: "personal_partial", customMerchant: "velvet vinyl" },
  { dayOffset: 175, amount: 49.0, category: "Shopping", description: "Bramble porcelain vase", slice: "personal_partial", customMerchant: "bramble ceramics" },
  { dayOffset: 176, amount: 63.0, category: "Bills", description: "Summit fiber maintenance", slice: "personal_partial", customMerchant: "summit fiberlink" },
  { dayOffset: 177, amount: 88.0, category: "Other", description: "Harborview hygienist visit", slice: "personal_partial", customMerchant: "harborview dental" },

  { dayOffset: 178, amount: 14.5, category: "Food", description: "Juniper walnut scone", slice: "personal_partial", customMerchant: "juniper bakery" },
  { dayOffset: 179, amount: 38.0, category: "Transportation", description: "Ironbridge express zone", slice: "personal_partial", customMerchant: "ironbridge transit" },
  { dayOffset: 180, amount: 42.0, category: "Entertainment", description: "Silverline festival pass", slice: "personal_partial", customMerchant: "silverline cinemas" },
  { dayOffset: 181, amount: 86.0, category: "Shopping", description: "Hearthstone linen curtains", slice: "personal_partial", customMerchant: "hearthstone home" },
  { dayOffset: 182, amount: 142.0, category: "Bills", description: "Meridian thermostat credit", slice: "personal_partial", customMerchant: "meridian energy" },
  { dayOffset: 183, amount: 45.0, category: "Other", description: "Beacon zipper replacement", slice: "personal_partial", customMerchant: "beacon tailors" },

  { dayOffset: 184, amount: 16.0, category: "Food", description: "Midday sandwich and snack", slice: "common" },
  { dayOffset: 185, amount: 19.5, category: "Transportation", description: "Ferry commuter ticket", slice: "common" },
  { dayOffset: 186, amount: 18.0, category: "Entertainment", description: "Cinema popcorn combo", slice: "common" },
  { dayOffset: 187, amount: 61.0, category: "Shopping", description: "Household retail essentials", slice: "common" },
  { dayOffset: 188, amount: 77.0, category: "Bills", description: "Cable telecom package", slice: "common" },
  { dayOffset: 189, amount: 52.0, category: "Other", description: "College textbook order", slice: "common" },
  { dayOffset: 190, amount: 11.5, category: "Food", description: "Alder & Oat", slice: "personal_repeat", customMerchant: "alder oat" },
  { dayOffset: 191, amount: 23.0, category: "Food", description: "Marigold Dumpling", slice: "personal_repeat", customMerchant: "marigold dumpling" },
];

const HOLDOUT_BASE_DATE = "2026-04-01";

export const CATEGORIZATION_HOLDOUT_FIXTURE: readonly LabeledEvalExpense[] =
  RAW_HOLDOUT_ITEMS.map((item, idx) => {
    const date = isoDateFromOffset(HOLDOUT_BASE_DATE, item.dayOffset);
    const timestamp = `${date}T15:${String(idx % 60).padStart(2, "0")}:00.000Z`;
    return {
      slice: item.slice,
      customMerchant: item.customMerchant,
      expense: {
        id: `holdout-${String(idx + 1).padStart(3, "0")}`,
        date,
        amount: item.amount,
        category: item.category,
        description: item.description,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    };
  });

/** Pure abstention inputs (gibberish, numeric-only, punctuation, short strings). */
export const HOLDOUT_ABSTAIN_INPUTS: readonly string[] = [
  "",
  " ",
  "a",
  "12345",
  "99.99",
  "!!! ??? ---",
  "xqzv blorpt",
  "qwertyuiop asdfghjkl",
  "zzzzz mmmmm",
];

/** Dedicated ~85% Food / 15% rare-class imbalance training set + probes. */
export function buildHoldoutImbalanceSlice(): {
  readonly trainingExpenses: readonly Expense[];
  readonly referenceDate: string;
} {
  const referenceDate = "2026-10-01";
  const trainingExpenses: Expense[] = [];

  for (let i = 0; i < 85; i += 1) {
    const date = isoDateFromOffset("2026-07-01", i);
    trainingExpenses.push({
      id: `imb-food-${i + 1}`,
      date,
      amount: 12.5 + (i % 9),
      category: "Food",
      description:
        i === 84
          ? "Zestbowl unique specialty"
          : `Daily bento spot ${i % 15} lunch`,
      createdAt: `${date}T12:00:00.000Z`,
      updatedAt: `${date}T12:00:00.000Z`,
    });
  }

  const rare: Array<{ category: ExpenseCategory; description: string }> = [
    { category: "Bills", description: "Municipal water bill" },
    { category: "Bills", description: "Home electricity bill" },
    { category: "Bills", description: "Fiber internet plan" },
    { category: "Other", description: "Passport office fee" },
    { category: "Other", description: "Neighborhood charity donation" },
    { category: "Other", description: "Notary seal fee" },
    { category: "Transportation", description: "Airport subway fare" },
    { category: "Transportation", description: "Highway bridge toll" },
    { category: "Transportation", description: "Downtown parking meter" },
    { category: "Shopping", description: "Winter jacket order" },
    { category: "Shopping", description: "Running sneakers pair" },
    { category: "Shopping", description: "Desk lamp purchase" },
    { category: "Entertainment", description: "Evening concert tickets" },
    { category: "Entertainment", description: "Cinema movie admission" },
    { category: "Entertainment", description: "Bowling alley night" },
  ];

  rare.forEach((item, idx) => {
    const date = isoDateFromOffset("2026-08-01", idx * 3);
    trainingExpenses.push({
      id: `imb-rare-${idx + 1}`,
      date,
      amount: 45,
      category: item.category,
      description: item.description,
      createdAt: `${date}T14:00:00.000Z`,
      updatedAt: `${date}T14:00:00.000Z`,
    });
  });

  return { trainingExpenses, referenceDate };
}

/** Dedicated mid-stream habit drift sequence for a recurring custom merchant. */
export const HOLDOUT_DRIFT_SEQUENCE: readonly Expense[] = [
  {
    id: "drift-1",
    date: "2025-06-01",
    amount: 25,
    category: "Food",
    description: "Lantern Hall",
    createdAt: "2025-06-01T12:00:00.000Z",
    updatedAt: "2025-06-01T12:00:00.000Z",
  },
  {
    id: "drift-2",
    date: "2026-09-01",
    amount: 40,
    category: "Entertainment",
    description: "Lantern Hall",
    createdAt: "2026-09-01T20:00:00.000Z",
    updatedAt: "2026-09-01T20:00:00.000Z",
  },
  {
    id: "drift-3",
    date: "2026-09-15",
    amount: 42,
    category: "Entertainment",
    description: "Lantern Hall",
    createdAt: "2026-09-15T20:00:00.000Z",
    updatedAt: "2026-09-15T20:00:00.000Z",
  },
];
