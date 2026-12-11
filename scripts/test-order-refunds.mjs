import assert from 'node:assert/strict';
import {ordersFor, ordersForCell, partnerTriangleHistory, orderTotals, returnedQuantity, summarizeOrders} from '../src/cabinet/components/ordersData.js';

const [partial, full] = ordersFor('refund');
assert.equal(returnedQuantity(partial.items[0]), 1);
assert.equal(orderTotals(partial).netGoodsCents, 123000);
assert.equal(orderTotals(partial).netBV, 184.5);
assert.equal(summarizeOrders([partial, full]).count, 1);
for (const order of [partial, full]) {
  const credited = order.refunds.reduce((sum, refund) => sum + refund.amountCents, 0);
  const retained = (order.retainedCents ?? 0) + (order.companyBonusCents ?? 0);
  assert.equal(credited + retained, orderTotals(order).refundCents);
  assert.equal(order.payments.reduce((sum, payment) => sum + payment.amountCents, 0), orderTotals(order).paidCents);
}
console.log('PASS refund reconciliation and partial quantities');


const triangle = partnerTriangleHistory();
const visibleOrders = (id, isMain = false) => ordersForCell(triangle, {id, isMain}).map(order => order.id);
assert.deepEqual(visibleOrders('3000115', true), ['100287', '100288', '100289']);
assert.deepEqual(visibleOrders('3000123'), ['100288']);
assert.deepEqual(visibleOrders('3000124'), ['100289']);
assert.deepEqual(visibleOrders('3000098', true), []);
assert.deepEqual(triangle.map(order => orderTotals(order).paidCents), [29000, 12000, 12000]);
console.log('PASS triangle payer and recipient history');
