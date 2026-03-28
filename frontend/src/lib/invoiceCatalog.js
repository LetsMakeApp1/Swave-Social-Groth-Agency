const CATEGORY_ORDER = ['Subscription', 'Setup', 'Add-on', 'Campaign', 'Content', 'Development', 'Operations', 'Consulting', 'Other'];

export const DEFAULT_INVOICE_CATALOG = [
  { id: 'starter_monthly', name: 'Starter Plan - Monthly', category: 'Subscription', rate: 150, description: 'Starter subscription' },
  { id: 'growth_monthly', name: 'Growth Plan - Monthly', category: 'Subscription', rate: 250, description: 'Growth subscription' },
  { id: 'scale_monthly', name: 'Scale Plan - Monthly', category: 'Subscription', rate: 400, description: 'Scale subscription' },
  { id: 'custom', name: 'Custom Service', category: 'Other', rate: 0, description: 'Custom service or adjustment' },
];

const normalizeAmount = (value) => {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount : 0;
};

const humanize = (value) => {
  if (!value) return 'Other';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const buildTierDescription = (tier = {}) => {
  const parts = [];
  const posts = tier?.limits?.posts_per_month;
  const platforms = tier?.limits?.platforms;

  if (posts === -1) parts.push('Unlimited posts');
  else if (posts) parts.push(`${posts} posts/month`);

  if (platforms === -1) parts.push('Unlimited platforms');
  else if (platforms) parts.push(`${platforms} platforms`);

  return parts.join(', ') || tier.description || 'Subscription package';
};

const isRecurringService = (service = {}) => {
  const paymentStructure = String(service.payment_structure || '').toLowerCase();
  const billingCycle = String(service.billing_cycle || '').toLowerCase();
  return ['retainer', 'subscription', 'recurring'].includes(paymentStructure)
    || ['monthly', 'quarterly'].includes(billingCycle)
    || (!service.is_one_time && normalizeAmount(service.monthly_cost) > 0);
};

const getServicePrimaryRate = (service = {}) => {
  if (isRecurringService(service)) {
    return normalizeAmount(service.price_range_ec?.max) || normalizeAmount(service.monthly_cost);
  }
  return normalizeAmount(service.price_range_ec?.max)
    || normalizeAmount(service.setup_cost)
    || normalizeAmount(service.setup_fee);
};

const getServiceDescription = (service = {}) => {
  return service.description
    || service.best_for
    || service.expected_outcome
    || (service.whats_included || []).slice(0, 2).join(' • ')
    || 'Rate card service';
};

export const buildInvoiceCatalog = (rateCard) => {
  if (!rateCard) return DEFAULT_INVOICE_CATALOG;

  const catalog = [];
  const tiers = rateCard.tiers || {};

  Object.entries(tiers).forEach(([tierId, tier]) => {
    const monthlyRate = normalizeAmount(tier.monthly_cost);
    if (monthlyRate > 0) {
      catalog.push({
        id: `tier_${tierId}_monthly`,
        source: 'tier',
        source_id: tierId,
        name: `${tier.name || humanize(tierId)} Plan - Monthly`,
        category: 'Subscription',
        rate: monthlyRate,
        description: buildTierDescription(tier),
      });
    }

    const setupRate = normalizeAmount(tier.setup_cost_max) || normalizeAmount(tier.setup_cost_min);
    if (setupRate > 0) {
      catalog.push({
        id: `tier_${tierId}_setup`,
        source: 'tier',
        source_id: tierId,
        name: `Setup Fee - ${tier.name || humanize(tierId)}`,
        category: 'Setup',
        rate: setupRate,
        description: tier.description || 'Rate card setup fee',
      });
    }
  });

  (rateCard.services || [])
    .filter((service) => service.active !== false)
    .forEach((service) => {
      const primaryRate = getServicePrimaryRate(service);
      if (primaryRate > 0) {
        catalog.push({
          id: service.id,
          source: 'service',
          source_id: service.id,
          name: service.service_name || service.name || humanize(service.id),
          category: humanize(service.service_category || service.category),
          rate: primaryRate,
          description: getServiceDescription(service),
        });
      }

      const setupFee = normalizeAmount(service.setup_fee);
      if (setupFee > 0 && isRecurringService(service)) {
        catalog.push({
          id: `${service.id}_setup`,
          source: 'service_setup',
          source_id: service.id,
          name: `${service.service_name || service.name || humanize(service.id)} — Setup`,
          category: 'Setup',
          rate: setupFee,
          description: `Setup for ${service.service_name || service.name || humanize(service.id)}`,
        });
      }
    });

  const uniqueCatalog = catalog.filter((item, index, arr) => arr.findIndex((entry) => entry.id === item.id) === index);
  uniqueCatalog.push(DEFAULT_INVOICE_CATALOG.find((item) => item.id === 'custom'));

  return uniqueCatalog.sort((a, b) => {
    const categoryDiff = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
    if (categoryDiff !== 0) return categoryDiff;
    return a.name.localeCompare(b.name);
  });
};

export const getInvoiceCatalogCategories = (catalog = []) => {
  const categories = [...new Set(catalog.map((item) => item.category))];
  return categories.sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b));
};

export const getInvoiceLineItems = (invoice = {}) => invoice.line_items || invoice.items || [];