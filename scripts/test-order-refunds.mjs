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
console.log('PASS refund reconciliation and partial quantities');
