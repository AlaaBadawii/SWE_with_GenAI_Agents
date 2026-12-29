"use client";

import {
  Car,
  Film,
  MoreHorizontal,
  Receipt,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { ExpenseCategory } from "@/types/expense";

interface CategoryIconProps {
  category: ExpenseCategory;
  className?: string;
}

export function CategoryIcon({
  category,
  className = "h-4 w-4",
}: CategoryIconProps) {
  switch (category) {
    case "Food":
      return <Utensils className={className} />;
    case "Transportation":
      return <Car className={className} />;
    case "Entertainment":
      return <Film className={className} />;
    case "Shopping":
      return <ShoppingBag className={className} />;
    case "Bills":
      return <Receipt className={className} />;
    case "Other":
    default:
      return <MoreHorizontal className={className} />;
  }
}
