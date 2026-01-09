// lib/logic.ts

export type Surcharge = {
  code: string;
  amount: number;
};

export type RateResult = {
  id: string;
  carrier: string;
  basePrice: number;
  surchargeTotal: number;
  totalCost: number;
  transitTime: number;
  tags: string[];
  reasoning: string;
};

export function processRates(rates: any[]): RateResult[] {
  // 1. Map and Calculate Totals
  const processed = rates.map((rate) => {
    // PARSE & SUM SURCHARGES
    // The DB returns surcharges as a JSON array. We reduce it to a sum.
    const surcharges: Surcharge[] = rate.surcharges || [];
    
    const surchargeTotal = surcharges.reduce((sum, item) => {
      return sum + Number(item.amount);
    }, 0);

    const basePrice = Number(rate.base_price);
    const totalCost = basePrice + surchargeTotal;
    
    return {
      id: rate.id,
      carrier: rate.carriers?.name || 'Unknown Carrier', // Safety check
      basePrice,
      surchargeTotal,
      totalCost,
      transitTime: rate.transit_time,
      isDirect: rate.service_type === 'Direct',
      tags: [] as string[],
      reasoning: ''
    };
  });

  // 2. Sort to find winners (Cheapest & Fastest)
  if (processed.length === 0) return [];
  
  const cheapest = [...processed].sort((a, b) => a.totalCost - b.totalCost)[0];
  const fastest = [...processed].sort((a, b) => a.transitTime - b.transitTime)[0];

  // 3. Apply The "Niyad" Logic (Expert Insight)
  return processed.map((option) => {
    // Reset tags
    option.tags = [];

    // Tagging
    if (option.id === cheapest.id) option.tags.push('Cheapest');
    if (option.id === fastest.id) option.tags.push('Fastest');

    // Reasoning Generation
    if (option.tags.includes('Cheapest') && option.tags.includes('Fastest')) {
      option.tags.push('Best Value');
      option.reasoning = "The clear winner. Lowest price and fastest transit.";
    } else if (option.tags.includes('Cheapest')) {
      const timeDiff = option.transitTime - fastest.transitTime;
      option.reasoning = `Save money, but expect ${timeDiff} days longer transit compared to ${fastest.carrier}.`;
    } else if (option.tags.includes('Fastest')) {
      const costDiff = option.totalCost - cheapest.totalCost;
      option.reasoning = `Fastest option, but you pay a $${costDiff} premium over market low.`;
    } else {
      option.reasoning = "Standard market rate.";
    }

    return option;
  }).sort((a, b) => a.totalCost - b.totalCost); // Default view: Sort by Price
}