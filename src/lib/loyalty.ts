import User from "@/models/User";

// Calculate points earned from order total
export function calculateEarnedPoints(grandTotal: number): number {
  const EARN_RATE = 0.1; // 1 point per 10 currency units
  return Math.floor(grandTotal * EARN_RATE);
}

// Convert requested points to discount amount
export function convertPointsToDiscount(
  pointsToRedeem: number,
  availablePoints: number,
): { discount: number; pointsUsed: number } {
  if (pointsToRedeem <= 0 || availablePoints <= 0) {
    return { discount: 0, pointsUsed: 0 };
  }

  const usablePoints = Math.min(pointsToRedeem, availablePoints);
  const POINT_VALUE = 0.5; // Each point gives 0.5 discount
  const discount = Number((usablePoints * POINT_VALUE).toFixed(2));

  return { discount, pointsUsed: usablePoints };
}

// Credit earned points to user account
export async function awardLoyaltyPoints(userId: string, pointsEarned: number) {
  if (!userId || pointsEarned <= 0) return;
  await User.findByIdAndUpdate(userId, {
    $inc: { loyaltyPoints: pointsEarned },
  });
}

// Deduct redeemed points from user account
export async function deductLoyaltyPoints(userId: string, pointsUsed: number) {
  if (!userId || pointsUsed <= 0) return;
  await User.findByIdAndUpdate(userId, {
    $inc: { loyaltyPoints: -pointsUsed },
  });
}
