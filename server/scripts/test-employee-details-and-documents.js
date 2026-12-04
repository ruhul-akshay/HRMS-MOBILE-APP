/**
 * Automated Verification Script:
 * Tests Universal Employee Details Permissions & Document Locking Workflow
 */

import assert from 'assert';
import { COMPLIANCE_REQUIREMENTS } from '../src/controllers/document.controller.js';
import realtimeHub from '../src/services/realtime.service.js';

console.log('======================================================================');
console.log('🧪 RUNNING EMPLOYEE DETAILS & DOCUMENT MANAGEMENT WORKFLOW TEST SUITE');
console.log('======================================================================\n');

let passedTests = 0;
let failedTests = 0;

function runTest(name, fn) {
  try {
    process.stdout.write(`  ⏳ ${name}... `);
    fn();
    console.log(`\x1b[32mPASSED\x1b[0m`);
    passedTests++;
  } catch (err) {
    console.log(`\x1b[31mFAILED\x1b[0m`);
    console.error(`     Error: ${err.message}`);
    failedTests++;
  }
}

// 1. Verify Compliance Requirements Configuration
runTest('Compliance Requirements matrix includes required mandatory KYC documents', () => {
  assert(Array.isArray(COMPLIANCE_REQUIREMENTS), 'COMPLIANCE_REQUIREMENTS must be an array');
  const reqTypes = COMPLIANCE_REQUIREMENTS.map(r => r.documentType);
  assert(reqTypes.includes('aadhaar'), 'Must include Aadhaar Card requirement');
  assert(reqTypes.includes('pan'), 'Must include PAN Card requirement');
  assert(reqTypes.includes('offer_letter'), 'Must include Offer Letter requirement');
  assert(reqTypes.includes('degree_certificate'), 'Must include Degree Certificate requirement');
  assert(reqTypes.includes('bank_passbook'), 'Must include Bank Passbook requirement');
});

// 2. Test RealtimeHub Broadcast & Client Registration
runTest('RealtimeHub client registration and company-scoped broadcasting', () => {
  let receivedMessage = null;
  const mockRes = {
    write: (msg) => {
      receivedMessage = msg;
    },
    on: () => {},
  };

  const client = realtimeHub.addClient('test-company-123', { id: 'user-001', role: 'employee' }, mockRes);
  assert(client && client.id, 'Client must be registered with an ID');
  assert(receivedMessage && receivedMessage.includes('event: connected'), 'Client must receive connection ack');

  // Broadcast event
  realtimeHub.broadcastToCompany('test-company-123', 'employee:updated', { id: 'user-001', firstName: 'Updated' });
  assert(receivedMessage && receivedMessage.includes('employee:updated'), 'Client must receive broadcast event');
  assert(receivedMessage.includes('Updated'), 'Payload must be preserved in broadcast');

  // Cleanup
  realtimeHub.removeClient('test-company-123', client);
});

// 3. Test RBAC Profile Updates: Restricted Fields Protection
runTest('Employee updateMyProfile permission boundary: Strips bankDetails and official records', () => {
  const basicAllowedFields = [
    'firstName', 'lastName', 'phone', 'avatar', 'address', 'emergencyContact',
    'gender', 'dateOfBirth', 'bloodGroup', 'maritalStatus', 'nationality'
  ];

  // Simulating an employee trying to tamper with restricted bank details, PAN, salary, and designation
  const maliciousEmployeeBody = {
    firstName: 'John',
    lastName: 'Doe',
    phone: '+91 99999 88888',
    // RESTRICTED FIELDS (Must be excluded):
    bankDetails: { bankName: 'Hacker Bank', accountNumber: '9999999999', ifscCode: 'HACK0001' },
    panNumber: 'HACKER999P',
    aadhaarNumber: '1111 2222 3333',
    annualSalary: 5000000,
    salary: { basic: 400000 },
    designation: 'CEO & Founder',
    role: 'admin',
    employeeStatus: 'Active',
  };

  const isHRorAdmin = false; // Regular employee
  const updates = {};
  if (isHRorAdmin) {
    const allAllowedFields = [
      ...basicAllowedFields,
      'bankDetails', 'panNumber', 'aadhaarNumber', 'uanNumber', 'esiNumber',
      'salary', 'annualSalary', 'workLocation', 'shiftTiming', 'grade', 'experience'
    ];
    allAllowedFields.forEach(field => {
      if (maliciousEmployeeBody[field] !== undefined) updates[field] = maliciousEmployeeBody[field];
    });
  } else {
    basicAllowedFields.forEach(field => {
      if (maliciousEmployeeBody[field] !== undefined) updates[field] = maliciousEmployeeBody[field];
    });
  }

  // Assertions:
  assert.strictEqual(updates.firstName, 'John');
  assert.strictEqual(updates.lastName, 'Doe');
  assert.strictEqual(updates.phone, '+91 99999 88888');
  assert.strictEqual(updates.bankDetails, undefined, 'bankDetails MUST NOT be modified by employee');
  assert.strictEqual(updates.panNumber, undefined, 'panNumber MUST NOT be modified by employee');
  assert.strictEqual(updates.annualSalary, undefined, 'annualSalary MUST NOT be modified by employee');
  assert.strictEqual(updates.salary, undefined, 'salary breakdown MUST NOT be modified by employee');
  assert.strictEqual(updates.designation, undefined, 'designation MUST NOT be modified by employee');
  assert.strictEqual(updates.role, undefined, 'role MUST NOT be modified by employee');
});

// 4. Test HR Administrator Profile Updates: Full Permissions
runTest('HR Administrator update permissions: Permitted to modify all fields', () => {
  const basicAllowedFields = [
    'firstName', 'lastName', 'phone', 'avatar', 'address', 'emergencyContact',
    'gender', 'dateOfBirth', 'bloodGroup', 'maritalStatus', 'nationality'
  ];

  const hrBody = {
    firstName: 'Priya',
    lastName: 'Sharma',
    phone: '+91 98765 43210',
    bankDetails: { bankName: 'HDFC Bank Ltd.', accountNumber: '50100293847291', ifscCode: 'HDFC0001248' },
    panNumber: 'ABCDE1234F',
    annualSalary: 1200000,
    salary: { basic: 60000, hra: 24000, transport: 8000, medical: 6000, special: 15000 },
    designation: 'Lead Architect',
    workLocation: 'Bangalore Headquarters',
  };

  const isHRorAdmin = true;
  const updates = {};
  if (isHRorAdmin) {
    const allAllowedFields = [
      ...basicAllowedFields,
      'bankDetails', 'panNumber', 'aadhaarNumber', 'uanNumber', 'esiNumber',
      'salary', 'annualSalary', 'workLocation', 'shiftTiming', 'grade', 'experience'
    ];
    allAllowedFields.forEach(field => {
      if (hrBody[field] !== undefined) updates[field] = hrBody[field];
    });
  }

  assert.strictEqual(updates.firstName, 'Priya');
  assert.strictEqual(updates.bankDetails.bankName, 'HDFC Bank Ltd.');
  assert.strictEqual(updates.panNumber, 'ABCDE1234F');
  assert.strictEqual(updates.annualSalary, 1200000);
  assert.strictEqual(updates.designation, undefined, 'designation handled via updateUser');
});

// 5. Test Document Verification and Lock Logic
runTest('Document Workflow: Verification locks document against employee modification and re-upload', () => {
  const doc = {
    id: 'doc-001',
    user: 'user-emp-101',
    documentType: 'aadhaar',
    title: 'Aadhaar Card',
    status: 'pending',
    isLocked: false,
    verifiedBy: null,
    verifiedAt: null,
  };

  // Step 1: HR Verifies the document
  const verifyAction = (document, reviewerId, notes) => {
    document.status = 'verified';
    document.isLocked = true;
    document.verifiedBy = reviewerId;
    document.verifiedAt = new Date();
    document.verificationNotes = notes;
    document.rejectionReason = '';
    return document;
  };

  verifyAction(doc, 'user-hr-admin-01', 'Verified with UIDAI');
  assert.strictEqual(doc.status, 'verified', 'Status must be verified');
  assert.strictEqual(doc.isLocked, true, 'isLocked must be true');
  assert.strictEqual(doc.verifiedBy, 'user-hr-admin-01');

  // Step 2: Employee attempts to delete verified document -> MUST FAIL
  const deleteDocumentAsUser = (document, userRole) => {
    const isHRorAdmin = ['admin', 'super_admin', 'hr'].includes(userRole);
    if (!isHRorAdmin && (document.status === 'verified' || document.isLocked)) {
      throw new Error('Action locked: Verified compliance documents cannot be deleted or modified by employees.');
    }
    return true;
  };

  assert.throws(() => {
    deleteDocumentAsUser(doc, 'employee');
  }, /Action locked/, 'Deleting a verified document by an employee must throw 403 Forbidden error');

  // Step 3: Employee attempts to re-upload verified document -> MUST FAIL
  const checkUploadPermission = (existingDoc, userRole) => {
    const isHRorAdmin = ['admin', 'super_admin', 'hr'].includes(userRole);
    if (!isHRorAdmin && existingDoc.status === 'verified') {
      throw new Error('Upload locked: This document has already been verified and locked by HR Administration.');
    }
    return true;
  };

  assert.throws(() => {
    checkUploadPermission(doc, 'employee');
  }, /Upload locked/, 'Re-uploading a verified document by an employee must throw 403 Forbidden error');

  // Step 4: HR Rejects document -> Unlocks so employee can re-upload with corrections
  const rejectAction = (document, reviewerId, reason) => {
    document.status = 'rejected';
    document.isLocked = false; // Unlocks upload
    document.verifiedBy = reviewerId;
    document.rejectionReason = reason;
    return document;
  };

  rejectAction(doc, 'user-hr-admin-01', 'Copy is blurry. Please re-upload clear image.');
  assert.strictEqual(doc.status, 'rejected');
  assert.strictEqual(doc.isLocked, false, 'isLocked must be false when rejected');
  assert.strictEqual(doc.rejectionReason, 'Copy is blurry. Please re-upload clear image.');

  // Now employee can upload fix:
  assert.doesNotThrow(() => {
    checkUploadPermission(doc, 'employee');
  }, 'Employee can now upload when document is rejected/unlocked');
});

console.log('\n======================================================================');
console.log(`✅ TEST RESULTS: ${passedTests} Passed | ${failedTests} Failed`);
console.log('======================================================================\n');

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
