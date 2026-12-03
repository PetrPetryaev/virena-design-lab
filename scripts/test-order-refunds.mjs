import assert from 'node:assert/strict';
import {ordersFor, ordersForCell, orderTotals, returnedQuantity, summarizeOrders, readSessionOrders} from '../src/cabinet/components/ordersData.js';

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
const session=main.map((order,index)=>({...order,demo:true,cellId:['main','left','right'][index],paymentGroupId:'one'}));
assert.equal(ordersForCell(session,{id:'main',isMain:true}).length,3);
assert.deepEqual(ordersForCell(session,{id:'left',role:'left'}).map(order=>order.cellId),['left']);
assert.deepEqual(ordersForCell(session,{id:'right',role:'right'}).map(order=>order.cellId),['right']);
assert.deepEqual(summarizeOrders(session),{count:0,goodsCents:0,bv:0});
const pending={...session[0],id:'300001',status:'awaiting',quote:{physical:false,goodsCents:180000,deliveryCents:0,taxCents:0,bonusCents:0,payableCents:180000}};
assert.equal(readSessionOrders(JSON.stringify([pending])).length,1);
assert.equal(readSessionOrders(JSON.stringify([{...pending,paymentGroupId:undefined}])).length,0);
console.log('PASS refund reconciliation, partial quantities and shared payment');
