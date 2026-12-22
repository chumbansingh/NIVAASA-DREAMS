import test from 'node:test';
import assert from 'node:assert/strict';
import { staff, recordId, activeEngineers, engineerPayload, professionalPayload, servicePayload, projectPayload, nepalTimestamp, nepalInput, slotPayload, appointmentPayload, decisionPayload, appointmentActions } from '../src/services/staffApi.js';
import { createEngineerSchema, updateEngineerSchema, listEngineersSchema } from '../../backend/validators/engineerValidator.js';
import { createServiceSchema, updateServiceSchema, listAdminServicesSchema } from '../../backend/validators/serviceValidator.js';
import { createProjectSchema, updateProjectSchema, adminProjectFilterSchema } from '../../backend/validators/projectValidator.js';
import { createAppointmentSchema, updateAppointmentSchema, assignEngineerSchema, assignmentDecisionSchema, appointmentFilterSchema, assignmentHistorySchema } from '../../backend/validators/appointmentValidator.js';
import { listUsersSchema, updateUserStatusSchema } from '../../backend/validators/userValidator.js';
import { consultationFilterSchema, updateConsultationStatusSchema } from '../../backend/validators/consultationValidator.js';
import { listMessagesSchema, updateMessageReadSchema } from '../../backend/validators/messageValidator.js';
import { activityFilterSchema } from '../../backend/validators/activityValidator.js';
const response = (data, status = 200) => new Response(JSON.stringify({
  success: status < 400,
  message: status < 400 ? 'OK' : 'Booking conflict',
  data
}), {
  status
});
const engineer = {
  full_name: 'Example Engineer',
  email: 'ENGINEER@example.test',
  password: 'Example-pass-123',
  phone: '',
  discipline: 'Civil Engineering',
  designation: '',
  specialization: 'RCC'
};
const service = {
  title: ' Structural design ',
  description: '',
  icon: '',
  image_url: '/images/sample.jpg',
  is_active: true
};
const project = {
  title: 'Example project',
  description: 'Design study',
  category: 'Residential',
  location: 'Morang',
  client_name: 'Private client',
  status: 'ongoing',
  start_date: '2027-01-01',
  completion_date: '2027-03-01',
  cover_image: 'https://example.test/photo.webp',
  images: '/images/a.jpg\n\nhttps://example.test/b.webp',
  is_published: false
};
const slot = {
  engineer_id: '7',
  starts_at: '2030-01-15T10:00',
  ends_at: '2030-01-15T11:00',
  notes: ''
};
function mockExpected(t, expected) {
  let cursor = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const item = expected[cursor++];
    assert.ok(item, 'Unexpected request');
    assert.equal(options.credentials, 'include');
    const path = new URL(url, 'http://localhost');
    assert.equal(path.pathname, `/api${item.path}`);
    assert.equal(options.method, item.method || 'GET');
    if (item.query) {
      const actual = Object.fromEntries(path.searchParams);
      assert.deepEqual(actual, item.query);
      item.schema?.parse(actual);
    }
    if (item.body !== undefined) {
      const actual = JSON.parse(options.body);
      assert.deepEqual(actual, item.body);
      item.schema?.parse(actual);
    } else assert.equal(options.body, undefined);
    return response(item.data ?? {
      id: 1
    }, item.status || 200);
  });
  return () => assert.equal(cursor, expected.length);
}
test('admin list routes and strict filters match actual backend schemas', async t => {
  const inputs = [['users', '/users', {
    role: 'engineer',
    status: 'active',
    search: 'RCC & design'
  }, listUsersSchema], ['engineers', '/engineers', {
    status: 'active'
  }, listEngineersSchema], ['services', '/services/admin/all', {
    status: 'inactive'
  }, listAdminServicesSchema], ['projects', '/projects/admin/all', {
    publication: 'draft',
    status: 'ongoing',
    category: 'Residential'
  }, adminProjectFilterSchema], ['consultations', '/consultations', {
    status: 'reviewed',
    search: 'House'
  }, consultationFilterSchema], ['appointments', '/appointments', {
    assignment_status: 'pending',
    consultation_id: '15',
    engineer_id: '7',
    from: '2030-01-01',
    to: '2030-01-31'
  }, appointmentFilterSchema], ['messages', '/messages', {
    status: 'unread'
  }, listMessagesSchema], ['activity', '/admin/activity', {
    entity_type: 'appointments',
    actor_id: '7',
    action: 'updated'
  }, activityFilterSchema], ['assigned', '/appointments/assigned', {
    assignment_status: 'pending'
  }, appointmentFilterSchema], ['ownHistory', '/appointments/assigned/history', {
    decision: 'rejected'
  }, assignmentHistorySchema]];
  const verify = mockExpected(t, inputs.map(([, path, q, schema]) => ({
    path,
    query: {
      page: '1',
      limit: '10',
      ...q
    },
    schema,
    data: {
      pagination: {
        total: 0,
        total_pages: 0
      }
    }
  })));
  for (const [fn,, q] of inputs) assert.equal((await staff[fn]({
    page: 1,
    limit: 10,
    ...q
  })).pagination.total, 0);
  verify();
});
test('dashboard and details use protected endpoints; invalid record IDs cannot become paths', async t => {
  const inputs = [['dashboard', '/admin/dashboard'], ['ownEngineer', '/engineers/me'], ['user', '/users/7'], ['engineer', '/engineers/7'], ['service', '/services/admin/7'], ['project', '/projects/admin/7'], ['consultation', '/consultations/7'], ['appointment', '/appointments/7'], ['assignedDetail', '/appointments/assigned/7'], ['message', '/messages/7']];
  const verify = mockExpected(t, inputs.map(([, path]) => ({
    path
  })));
  for (const [fn] of inputs) await staff[fn](...(['dashboard', 'ownEngineer'].includes(fn) ? [] : [7]));
  for (const value of ['../users', '0', '2147483648', '1.5', '', null]) assert.throws(() => recordId(value), /Invalid record/);
  verify();
});
test('engineer provisioning and professional updates send only permitted fields', async t => {
  const body = engineerPayload(engineer);
  assert.equal(body.email, 'engineer@example.test');
  assert.ok(!Object.hasOwn(body, 'phone'));
  assert.ok(!Object.hasOwn(body, 'role'));
  const update = professionalPayload(engineer);
  const verify = mockExpected(t, [{
    path: '/engineers',
    method: 'POST',
    body,
    schema: createEngineerSchema,
    status: 201,
    data: {
      engineer: {
        id: 7
      }
    }
  }, {
    path: '/engineers/7',
    method: 'PATCH',
    body: update,
    schema: updateEngineerSchema
  }, {
    path: '/users/7/status',
    method: 'PATCH',
    body: {
      is_active: false
    },
    schema: updateUserStatusSchema
  }]);
  await staff.createEngineer(body);
  await staff.updateEngineer(7, update);
  await staff.userStatus(7, false);
  verify();
  assert.throws(() => engineerPayload({
    ...engineer,
    password: 'short'
  }), /Password/);
  assert.throws(() => engineerPayload({
    ...engineer,
    password: '😀'.repeat(19)
  }), /Password/);
});
test('service create/edit/deactivate uses nullable fields and exact API methods', async t => {
  const body = servicePayload(service);
  assert.equal(body.title, 'Structural design');
  assert.equal(body.description, null);
  const verify = mockExpected(t, [{
    path: '/services',
    method: 'POST',
    body,
    schema: createServiceSchema,
    status: 201
  }, {
    path: '/services/7',
    method: 'PATCH',
    body,
    schema: updateServiceSchema
  }, {
    path: '/services/7',
    method: 'DELETE'
  }]);
  await staff.createService(body);
  await staff.updateService(7, body);
  await staff.deleteService(7);
  verify();
  assert.throws(() => servicePayload({
    ...service,
    image_url: 'javascript:alert(1)'
  }), /image URL/);
});
test('project draft, publish, gallery and deletion contracts', async t => {
  const body = projectPayload(project);
  assert.deepEqual(body.images, ['/images/a.jpg', 'https://example.test/b.webp']);
  const published = {
    ...body,
    is_published: true
  };
  const verify = mockExpected(t, [{
    path: '/projects',
    method: 'POST',
    body,
    schema: createProjectSchema,
    status: 201
  }, {
    path: '/projects/7',
    method: 'PATCH',
    body: published,
    schema: updateProjectSchema
  }, {
    path: '/projects/7',
    method: 'DELETE'
  }]);
  await staff.createProject(body);
  await staff.updateProject(7, published);
  await staff.deleteProject(7);
  verify();
  assert.throws(() => projectPayload({
    ...project,
    completion_date: '2026-12-31'
  }), /Completion date/);
  assert.throws(() => projectPayload({
    ...project,
    images: Array(21).fill('/images/a.jpg').join('\n')
  }), /20 gallery/);
});
test('Nepal local time is independent of browser timezone, round trips and rejects invalid dates', () => {
  assert.equal(nepalTimestamp('2030-01-15T10:00'), '2030-01-15T04:15:00.000Z');
  assert.equal(nepalInput('2030-01-15T04:15:00Z'), '2030-01-15T10:00:00');
  assert.equal(nepalTimestamp('2030-01-15T00:00'), '2030-01-14T18:15:00.000Z');
  assert.throws(() => nepalTimestamp('2030-02-30T10:00'), /Invalid Nepal/);
  assert.throws(() => slotPayload({
    ...slot,
    ends_at: slot.starts_at
  }), /End time/);
});
test('consultation review, scheduling, rescheduling, override and reassignment match strict schemas', async t => {
  const body = appointmentPayload(slot, 15);
  const times = slotPayload(slot);
  const verify = mockExpected(t, [{
    path: '/consultations/15/status',
    method: 'PATCH',
    body: {
      status: 'reviewed'
    },
    schema: updateConsultationStatusSchema
  }, {
    path: '/appointments',
    method: 'POST',
    body,
    schema: createAppointmentSchema,
    status: 201
  }, {
    path: '/appointments/7',
    method: 'PATCH',
    body: times,
    schema: updateAppointmentSchema
  }, {
    path: '/appointments/7/assign',
    method: 'PATCH',
    body: {
      engineer_id: 9
    },
    schema: assignEngineerSchema
  }, {
    path: '/appointments/7',
    method: 'PATCH',
    body: {
      status: 'confirmed'
    },
    schema: updateAppointmentSchema
  }, {
    path: '/appointments/7/assignments',
    query: {
      page: '1',
      limit: '10',
      decision: 'accepted'
    },
    schema: assignmentHistorySchema
  }]);
  await staff.consultationStatus(15, 'reviewed');
  await staff.createAppointment(body);
  await staff.updateAppointment(7, times);
  await staff.assign(7, '9');
  await staff.updateAppointment(7, {
    status: 'confirmed'
  });
  await staff.history(7, {
    page: 1,
    limit: 10,
    decision: 'accepted'
  });
  verify();
});
test('engineer decisions retain assignment version, require reason and propagate conflict', async t => {
  const accept = decisionPayload(11, 'accept'),
    reject = decisionPayload(11, 'reject', ' Site visit '),
    complete = decisionPayload(11, 'complete');
  const verify = mockExpected(t, [{
    path: '/appointments/assigned/7/decision',
    method: 'PATCH',
    body: accept,
    schema: assignmentDecisionSchema,
    status: 409
  }, {
    path: '/appointments/assigned/7/decision',
    method: 'PATCH',
    body: reject,
    schema: assignmentDecisionSchema
  }, {
    path: '/appointments/assigned/7/decision',
    method: 'PATCH',
    body: complete,
    schema: assignmentDecisionSchema
  }]);
  await assert.rejects(staff.decide(7, 11, 'accept'), e => e.status === 409);
  await staff.decide(7, 11, 'reject', ' Site visit ');
  await staff.decide(7, 11, 'complete');
  verify();
  assert.throws(() => decisionPayload(11, 'reject', ' '), /Rejection reason/);
  assert.throws(() => decisionPayload(11, 'cancel'), /Invalid decision/);
});
test('available appointment actions respect status and scheduled end time', () => {
  const now = Date.parse('2030-01-15T10:00Z');
  const row = {
    status: 'scheduled',
    assignment_status: 'pending',
    starts_at: '2030-01-15T11:00Z',
    ends_at: '2030-01-15T12:00Z'
  };
  assert.equal(appointmentActions(row, now).accept, true);
  assert.equal(appointmentActions(row, now).complete, false);
  assert.equal(appointmentActions({
    ...row,
    assignment_status: 'rejected'
  }, now).confirm, false);
  assert.equal(appointmentActions({
    ...row,
    status: 'confirmed',
    assignment_status: 'accepted'
  }, now).complete, false);
  assert.equal(appointmentActions({
    ...row,
    status: 'confirmed',
    assignment_status: 'accepted',
    ends_at: '2030-01-15T09:00Z'
  }, now).complete, true);
  assert.equal(appointmentActions({
    ...row,
    status: 'cancelled'
  }, now).active, false);
});
test('active engineer picker traverses pages and deduplicates IDs', async t => {
  const verify = mockExpected(t, [{
    path: '/engineers',
    query: {
      page: '1',
      limit: '100',
      status: 'active'
    },
    schema: listEngineersSchema,
    data: {
      engineers: [{
        id: 1
      }, {
        id: 7
      }],
      pagination: {
        total_pages: 2
      }
    }
  }, {
    path: '/engineers',
    query: {
      page: '2',
      limit: '100',
      status: 'active'
    },
    schema: listEngineersSchema,
    data: {
      engineers: [{
        id: 7
      }, {
        id: 9
      }],
      pagination: {
        total_pages: 2
      }
    }
  }]);
  assert.deepEqual((await activeEngineers()).map(r => r.id), [1, 7, 9]);
  verify();
});
test('contact inbox read and delete mutations are explicit and compatible', async t => {
  const verify = mockExpected(t, [{
    path: '/messages/7/read',
    method: 'PATCH',
    body: {
      is_read: true
    },
    schema: updateMessageReadSchema
  }, {
    path: '/messages/7/read',
    method: 'PATCH',
    body: {
      is_read: false
    },
    schema: updateMessageReadSchema
  }, {
    path: '/messages/7',
    method: 'DELETE'
  }]);
  await staff.messageRead(7, true);
  await staff.messageRead(7, false);
  await staff.deleteMessage(7);
  verify();
});
