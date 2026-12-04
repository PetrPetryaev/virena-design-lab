import assert from 'node:assert/strict';
import {ordersFor, orderTotals, returnedQuantity, summarizeOrders} from '../src/cabinet/components/ordersData.js';

const [partial, full] = ordersFor('refund');
assert.equal(returnedQuantity(partial.items[0]), 1);
assert.equal(orderTotals(partial).netGoodsCents, 65000);
assert.equal(orderTotals(partial).netBV, 97.5);
assert.equal(summarizeOrders([partial, full]).count, 1);
for (const order of [partial, full]) {
  const credited = order.refunds.reduce((sum, refund) => sum + refund.amountCents, 0);
  const retained = (order.retainedCents ?? 0) + (order.companyBonusCents ?? 0);
  assert.equal(credited + retained, orderTotals(order).refundCents);
  assert.equal(order.payments.reduce((sum, payment) => sum + payment.amountCents, 0), orderTotals(order).paidCents);
}
const main = ordersFor('triangle-main'), lower = ordersFor('triangle-lower');
assert.equal(main.length, 3);
assert.equal(lower.length, 1);
assert.equal(lower[0].id, main[1].id);
assert.equal(lower[0].viewerId, lower[0].recipient.id);
assert.equal(new Set(main.map(order => order.commonPayment)).size, 1);
console.log('PASS refund reconciliation, partial quantities and shared payment');
