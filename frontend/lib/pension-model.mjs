export const pensionCapital = 1110832000000;
export const drvGap2023 = 39800000000;
export const distributionYears = [10, 15, 20, 25, 30];

export function pensionDistribution(years) {
  const annual = pensionCapital / years;
  return {annual, monthly: annual / 12, difference: annual - drvGap2023, percentage: annual / drvGap2023 * 100};
}
