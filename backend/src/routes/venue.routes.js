import { Router } from 'express';
import { authenticate, requirePermission as can } from '../middleware/auth.js';
import { loadVenue } from '../middleware/venueAccess.js';
import { validate } from '../middleware/validate.js';
import * as venue from '../controllers/venue.controller.js';
import * as menu from '../controllers/menu.controller.js';
import * as ops from '../controllers/operations.controller.js';
import * as billCtl from '../controllers/bill.controller.js';
import {
  billParams, generateBillBody, listBillsQuery, payBillBody, tableBillParams, voidBillBody,
} from '../validators/bill.validator.js';
import {
  createVenueBody, deleteVenueQuery, updateVenueBody, venueIdParams,
} from '../validators/venue.validator.js';
import {
  availabilityBody, categoryParams, createCategoryBody, createItemBody, itemParams, listItemsQuery,
  reorderCategoriesBody, updateCategoryBody, updateItemBody,
} from '../validators/menu.validator.js';
import {
  analyticsQuery, createMemberBody, createPlaqueBody, feedbackParams, integrationBody, integrationParams,
  listFeedbackQuery, listMembersQuery, listOrdersQuery, listStaffCallsQuery, memberParams, orderParams,
  plaqueParams, reportParams, staffCallParams, updateFeedbackBody, updateMemberBody, updateOrderStatusBody,
  updatePlaqueBody, updateStaffCallBody,
} from '../validators/operations.validator.js';

const router = Router();
router.use(authenticate);

router.get('/', can('venue:read'), venue.list);
router.post('/', can('venue:create'), validate({ body: createVenueBody }), venue.create);

// Everything below is scoped to one venue; loadVenue enforces tenant + assignment checks.
const scoped = Router({ mergeParams: true });
router.use('/:venueId', validate({ params: venueIdParams }), loadVenue, scoped);

scoped.get('/', can('venue:read'), venue.get);
scoped.patch('/', can('venue:update'), validate({ body: updateVenueBody }), venue.update);
scoped.delete('/', can('venue:delete'), validate({ query: deleteVenueQuery }), venue.remove);

// menu categories
scoped.get('/categories', can('menu:read'), menu.listCategories);
scoped.post('/categories', can('menu:write'), validate({ body: createCategoryBody }), menu.createCategory);
scoped.put('/categories/order', can('menu:write'), validate({ body: reorderCategoriesBody }), menu.reorderCategories);
scoped.patch('/categories/:categoryId', can('menu:write'), validate({ params: categoryParams, body: updateCategoryBody }), menu.updateCategory);
scoped.delete('/categories/:categoryId', can('menu:write'), validate({ params: categoryParams }), menu.deleteCategory);

// menu items
scoped.get('/menu-items', can('menu:read'), validate({ query: listItemsQuery }), menu.listItems);
scoped.post('/menu-items', can('menu:write'), validate({ body: createItemBody }), menu.createItem);
scoped.get('/menu-items/:itemId', can('menu:read'), validate({ params: itemParams }), menu.getItem);
scoped.patch('/menu-items/:itemId', can('menu:write'), validate({ params: itemParams, body: updateItemBody }), menu.updateItem);
scoped.put('/menu-items/:itemId/availability', can('menu:availability'), validate({ params: itemParams, body: availabilityBody }), menu.setAvailability);
scoped.post('/menu-items/:itemId/duplicate', can('menu:write'), validate({ params: itemParams }), menu.duplicateItem);
scoped.delete('/menu-items/:itemId', can('menu:write'), validate({ params: itemParams }), menu.deleteItem);

// plaques
scoped.get('/plaques', can('plaque:read'), ops.listPlaques);
scoped.post('/plaques', can('plaque:write'), validate({ body: createPlaqueBody }), ops.createPlaque);
scoped.get('/plaques/:plaqueId', can('plaque:read'), validate({ params: plaqueParams }), ops.getPlaque);
scoped.patch('/plaques/:plaqueId', can('plaque:write'), validate({ params: plaqueParams, body: updatePlaqueBody }), ops.updatePlaque);
scoped.delete('/plaques/:plaqueId', can('plaque:write'), validate({ params: plaqueParams }), ops.deletePlaque);

// loyalty members
scoped.get('/members', can('member:read'), validate({ query: listMembersQuery }), ops.listMembers);
scoped.post('/members', can('member:write'), validate({ body: createMemberBody }), ops.createMember);
scoped.get('/members/:memberId', can('member:read'), validate({ params: memberParams }), ops.getMember);
scoped.patch('/members/:memberId', can('member:write'), validate({ params: memberParams, body: updateMemberBody }), ops.updateMember);
scoped.post('/members/:memberId/stamps', can('stamp:add'), validate({ params: memberParams }), ops.addStamp);
scoped.delete('/members/:memberId', can('member:write'), validate({ params: memberParams }), ops.deleteMember);

// feedback inbox
scoped.get('/feedback', can('feedback:read'), validate({ query: listFeedbackQuery }), ops.listFeedback);
scoped.get('/feedback/:feedbackId', can('feedback:read'), validate({ params: feedbackParams }), ops.getFeedback);
scoped.patch('/feedback/:feedbackId', can('feedback:write'), validate({ params: feedbackParams, body: updateFeedbackBody }), ops.updateFeedback);
scoped.delete('/feedback/:feedbackId', can('feedback:write'), validate({ params: feedbackParams }), ops.deleteFeedback);

// orders & staff calls
scoped.get('/orders', can('order:read'), validate({ query: listOrdersQuery }), ops.listOrders);
scoped.get('/orders/:orderId', can('order:read'), validate({ params: orderParams }), ops.getOrder);
scoped.patch('/orders/:orderId', can('order:write'), validate({ params: orderParams, body: updateOrderStatusBody }), ops.updateOrderStatus);
scoped.get('/staff-calls', can('staffcall:read'), validate({ query: listStaffCallsQuery }), ops.listStaffCalls);
scoped.patch('/staff-calls/:callId', can('staffcall:write'), validate({ params: staffCallParams, body: updateStaffCallBody }), ops.updateStaffCall);

// table billing (GST bills per table; paying a bill clears the table)
scoped.get('/tables', can('bill:read'), billCtl.listTables);
scoped.post('/tables/:table/bill', can('bill:write'), validate({ params: tableBillParams, body: generateBillBody }), billCtl.generate);
scoped.get('/bills', can('bill:read'), validate({ query: listBillsQuery }), billCtl.list);
scoped.get('/bills/:billId', can('bill:read'), validate({ params: billParams }), billCtl.get);
scoped.post('/bills/:billId/pay', can('bill:write'), validate({ params: billParams, body: payBillBody }), billCtl.pay);
scoped.post('/bills/:billId/void', can('bill:void'), validate({ params: billParams, body: voidBillBody }), billCtl.voidBill);

// analytics & reports
scoped.get('/analytics/summary', can('analytics:read'), validate({ query: analyticsQuery }), ops.analyticsSummary);
scoped.get('/analytics/hourly', can('analytics:read'), ops.analyticsHourly);
scoped.get('/analytics/daily', can('analytics:read'), ops.analyticsDaily);
scoped.get('/analytics/top-items', can('analytics:read'), ops.analyticsTopItems);
scoped.get('/reports/:report', can('report:export'), validate({ params: reportParams }), ops.downloadReport);

// integrations
scoped.get('/integrations', can('integration:read'), venue.listIntegrations);
scoped.put('/integrations/:integration', can('integration:write'), validate({ params: integrationParams, body: integrationBody }), venue.setIntegration);

export default router;
