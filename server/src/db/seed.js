const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query, initDb } = require('./index');

const kigaliPlusDays = (days) =>
  new Date(Date.now() + days * 86400000).toLocaleDateString('en-CA', { timeZone: 'Africa/Kigali' });
const qrToken = () => crypto.randomBytes(8).toString('base64url');

// Demo data for LOCAL DEVELOPMENT ONLY. It deletes everything, so it needs --reset and never runs in production.
async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed a production database.');
  if (!process.argv.includes('--reset')) throw new Error('This deletes ALL data. Run again with --reset if that is what you want: npm run seed -- --reset');
  console.log('[Seed] Initializing Akazi database...');

  await initDb();

  // Reset collections for clean state
  try {
    await query('DELETE FROM audit_log');
    await query('DELETE FROM notifications');
    await query('DELETE FROM applications');
    await query('DELETE FROM jobs');
    await query('DELETE FROM job_seekers');
    await query('DELETE FROM employers');
    await query('DELETE FROM users');
  } catch (e) {
    console.warn('[Seed] Truncate notice:', e.message);
  }

  const demoPassword = process.env.SEED_PASSWORD || `Demo-${crypto.randomBytes(5).toString('hex')}9`;
  const defaultPassword = await bcrypt.hash(demoPassword, 10);

  // 1. System Administrator
  const adminRes = await query(
    `INSERT INTO users (role, status, name, email, password_hash, phone, terms_accepted, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id`,
    ['admin', 'approved', 'Akazi Administrator', 'admin@akazi.rw', defaultPassword, '+250 788 123 000', true]
  );
  const adminId = adminRes.rows[0].id;
  console.log(`[Seed] Created Admin: admin@akazi.rw (ID: ${adminId})`);
  console.log(`[Seed] Password for ALL demo accounts (admin@akazi.rw, hotel@serena.rw, ...): ${demoPassword}`);

  // 2. Verified Real Employer: Kigali Serena Hotel
  const hotelUserRes = await query(
    `INSERT INTO users (role, status, name, email, password_hash, phone, terms_accepted, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id`,
    ['employer', 'approved', 'Claudine Mukamana', 'hotel@serena.rw', defaultPassword, '+250 788 444 111', true]
  );
  const hotelUserId = hotelUserRes.rows[0].id;

  const hotelEmpRes = await query(
    `INSERT INTO employers (user_id, company_name, industry, website, location, contact_person, description, logo_url, registration_doc_url, payment_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [
      hotelUserId,
      'Kigali Serena Hotel',
      'Hospitality & Tourism',
      'https://www.serenahotels.com',
      'Nyarugenge, Kigali',
      'Claudine Mukamana (Human Resources)',
      'A leading 5-star hotel in Kigali providing hospitality, dining, conference facilities, and international accommodation services.',
      '',
      '/uploads/documents/serena_hotel_rdb_registration.pdf',
      'paid'
    ]
  );
  const hotelEmpId = hotelEmpRes.rows[0].id;

  // Initial verified payment
  await query(
    `INSERT INTO payments (employer_id, user_id, ref, amount, phone, provider, kind, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [hotelEmpId, hotelUserId, 'PAYPACK_SEED_SERENA_001', 5000, '+250 788 444 111', 'mtn', 'CASHIN', 'paid']
  );

  // Real positions created by Kigali Serena Hotel: Waitress, Chef, Front Desk Receptionist
  // Position 1: Restaurant Waitress / Waiter
  await query(
    `INSERT INTO jobs (
      employer_id, title, category, job_type, workplace_type, location,
      salary_range, working_conditions, responsibilities, description,
      requirements, benefits, custom_fields, deadline, status, qr_token
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      hotelEmpId,
      'Restaurant Waitress / Waiter',
      'Food & Beverage Service',
      'full-time',
      'On-site',
      'Kigali Serena Hotel, Nyarugenge',
      '180,000 - 220,000 RWF / month',
      'Shift-based schedule (morning shift: 6:30 AM - 3:00 PM or evening shift: 2:30 PM - 11:00 PM). Uniform provided. One hot meal per shift provided on site.',
      'Welcome dining guests courteously, present menus, take accurate food and beverage orders, coordinate with kitchen staff, serve meals, and maintain a clean dining room.',
      'We are hiring hospitality service staff for our main dining restaurant and garden terrace.',
      '• Secondary school certificate or TVET hospitality training\n• Good spoken English and Kinyarwanda (French is an added advantage)\n• Friendly, respectful customer service attitude\n• Physical fitness for standing and walking during service',
      'Duty meals, health insurance contribution, staff transport allowance for night shifts.',
      JSON.stringify([
        { id: 'experience_years', label: 'Previous experience in restaurant or hotel service (in years or months)', type: 'text', required: true }
      ]),
      kigaliPlusDays(25),
      'active',
      qrToken()
    ]
  );

  // Position 2: Line Cook / Commis Chef
  await query(
    `INSERT INTO jobs (
      employer_id, title, category, job_type, workplace_type, location,
      salary_range, working_conditions, responsibilities, description,
      requirements, benefits, custom_fields, deadline, status, qr_token
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      hotelEmpId,
      'Line Cook / Commis Chef',
      'Culinary & Kitchen',
      'full-time',
      'On-site',
      'Kigali Serena Hotel, Nyarugenge',
      '220,000 - 280,000 RWF / month',
      'Hot kitchen environment. 6 working days per week on scheduled shifts. Chef uniforms and laundry provided.',
      'Prepare food ingredients (mis en place), assist senior chefs in hot line cooking, maintain strict food hygiene standards, monitor food storage temperatures, and clean station after service.',
      'Join our culinary brigade delivering fresh local and international cuisine to restaurant and banquet guests.',
      '• Culinary arts diploma or vocational certificate from recognized institution\n• At least 1 year of practical kitchen experience\n• Knowledge of food safety and sanitation principles\n• Ability to work efficiently in a high-paced kitchen team',
      'Duty meals, medical insurance coverage, career progression opportunities within hotel group.',
      JSON.stringify([]),
      kigaliPlusDays(20),
      'active',
      qrToken()
    ]
  );

  // Position 3: Front Desk Receptionist
  await query(
    `INSERT INTO jobs (
      employer_id, title, category, job_type, workplace_type, location,
      salary_range, working_conditions, responsibilities, description,
      requirements, benefits, custom_fields, deadline, status, qr_token
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      hotelEmpId,
      'Front Desk Receptionist',
      'Front Office & Customer Service',
      'full-time',
      'On-site',
      'Kigali Serena Hotel, Nyarugenge',
      '250,000 - 320,000 RWF / month',
      '8-hour rotating shifts (day and night). Front office uniform provided.',
      'Greet arriving guests, process check-ins and check-outs, issue room keys, handle guest inquiries and phone calls, resolve guest requests, and process room payments.',
      'We are looking for a welcoming, organized Front Desk Receptionist to represent our hotel and deliver high quality guest hospitality.',
      '• Diploma or Bachelor degree in Hospitality Management, Public Relations, or related field\n• Fluent in English and Kinyarwanda; French is a strong asset\n• Computer literacy and familiarity with hotel reservation systems or basic database tools\n• Professional appearance and calm communication under pressure',
      'Uniforms, meal during shift, medical insurance, continuous training.',
      JSON.stringify([
        { id: 'languages', label: 'Languages spoken fluently', type: 'text', required: true }
      ]),
      kigaliPlusDays(30),
      'active',
      qrToken()
    ]
  );

  // 3. Pending Employer for Administrator Verification Review: Inyange Dairy Logistics Ltd
  const pendingUserRes = await query(
    `INSERT INTO users (role, status, name, email, password_hash, phone, terms_accepted, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id`,
    ['employer', 'pending', 'Jean Bosco Hakizimana', 'logistics@inyange.rw', defaultPassword, '+250 788 555 777', true]
  );
  const pendingUserId = pendingUserRes.rows[0].id;

  await query(
    `INSERT INTO employers (user_id, company_name, industry, website, location, contact_person, description, logo_url, registration_doc_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      pendingUserId,
      'Inyange Logistics Distribution Ltd',
      'Transportation & Logistics',
      'https://inyangeindustries.com',
      'Masaka, Kicukiro, Kigali',
      'Jean Bosco Hakizimana',
      'Refrigerated milk and beverage distribution network supplying retail stores and regional markets across Eastern and Northern provinces.',
      '',
      '/uploads/documents/inyange_logistics_registration.pdf'
    ]
  );

  // Admin notification for pending review
  await query(
    `INSERT INTO notifications (user_id, title, message, type, link)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      adminId,
      'New Business Verification Request',
      'Inyange Logistics Distribution Ltd registered and submitted incorporation documents for verification.',
      'employer_approval',
      '/admin'
    ]
  );

  // 4. Sample Job Seeker: Eric Manzi
  const seekerUserRes = await query(
    `INSERT INTO users (role, status, name, email, password_hash, phone, terms_accepted, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id`,
    ['employee', 'approved', 'Eric Manzi', 'eric.manzi@example.rw', defaultPassword, '+250 788 333 222', true]
  );
  const seekerUserId = seekerUserRes.rows[0].id;

  await query(
    `INSERT INTO job_seekers (user_id, gender, date_of_birth, education_level, location, headline, bio, skills, resume_url, portfolio_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      seekerUserId,
      'male',
      '1998-05-14',
      'TVET Hospitality Certificate',
      'Gasabo, Kigali',
      'Food & Beverage Service Specialist',
      'Experienced waiter with 2 years in customer hospitality and event catering.',
      'Customer Care, Table Service, English, Kinyarwanda, Cash Handling',
      '/uploads/resumes/eric_manzi_cv.pdf',
      ''
    ]
  );

  require('./makePdfs'); // sample PDFs for the demo records (written to the private local folder)
  console.log('[Seed] Database seeded with realistic baseline: Admin, Kigali Serena Hotel (3 positions), pending employer (Inyange Logistics), and candidate Eric Manzi.');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

module.exports = { seed };
