// The starter rate covers two screens.
export const starterDailyRate = 49;

// Preserve the original ten-screen bundle ratio (₹449 on ₹495).
const tenScreenPriceFactor = 449 / 495;

export const campaignScreenPricing = {
  2: starterDailyRate,
  4: starterDailyRate * 2,
  6: starterDailyRate * 3,
  8: starterDailyRate * 4,
  10: Math.round(starterDailyRate * 5 * tenScreenPriceFactor),
};
