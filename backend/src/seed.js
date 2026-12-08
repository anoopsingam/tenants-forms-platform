const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');

function generateShareToken() {
  return crypto.randomBytes(12).toString('base64url');
}

async function migrateDatabase() {
  await db.query('ALTER TABLE forms ADD COLUMN IF NOT EXISTS share_token VARCHAR(64)');

  const missingTokens = await db.query('SELECT id FROM forms WHERE share_token IS NULL');
  for (const row of missingTokens.rows) {
    await db.query('UPDATE forms SET share_token = $1 WHERE id = $2', [
      generateShareToken(),
      row.id,
    ]);
  }

  await db.query(
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_forms_share_token ON forms(share_token)'
  );
  await db.query('ALTER TABLE forms ALTER COLUMN share_token SET NOT NULL');
  await db.query('ALTER TABLE form_responses ALTER COLUMN employee_id DROP NOT NULL');
}

const DEFAULT_COMPONENTS = [
  {
    type_key: 'text',
    label: 'Short Text',
    default_placeholder: 'Enter short answer...',
    default_options: [],
  },
  {
    type_key: 'textarea',
    label: 'Paragraph Text',
    default_placeholder: 'Write detailed feedback...',
    default_options: [],
  },
  {
    type_key: 'number',
    label: 'Numeric Input',
    default_placeholder: '0',
    default_options: [],
  },
  {
    type_key: 'select',
    label: 'Dropdown Menu',
    default_placeholder: 'Select an option',
    default_options: ['Option 1', 'Option 2', 'Option 3'],
  },
  {
    type_key: 'radio',
    label: 'Single Choice (Radio)',
    default_placeholder: '',
    default_options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree'],
  },
  {
    type_key: 'checkbox',
    label: 'Multiple Choice (Checkboxes)',
    default_placeholder: '',
    default_options: ['Remote Work', 'Health Benefits', 'Learning Budget', 'Flexible Hours'],
  },
  {
    type_key: 'rating',
    label: '1-5 Star Rating',
    default_placeholder: '',
    default_options: ['1', '2', '3', '4', '5'],
  },
  {
    type_key: 'date',
    label: 'Date Picker',
    default_placeholder: '',
    default_options: [],
  },
  {
    type_key: 'boolean',
    label: 'Yes / No Toggle',
    default_placeholder: '',
    default_options: ['Yes', 'No'],
  },
  {
    type_key: 'nps',
    label: 'NPS Score (0-10)',
    default_placeholder: '',
    default_options: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  },
  {
    type_key: 'slider',
    label: 'Percentage Slider (0-100%)',
    default_placeholder: '',
    default_options: [],
  },
  {
    type_key: 'email',
    label: 'Work Email',
    default_placeholder: 'name@company.com',
    default_options: [],
  },
  {
    type_key: 'time',
    label: 'Time Picker',
    default_placeholder: '',
    default_options: [],
  },
  {
    type_key: 'url',
    label: 'Document / URL Link',
    default_placeholder: 'https://...',
    default_options: [],
  },
];

async function syncDefaultComponents() {
  for (const comp of DEFAULT_COMPONENTS) {
    const exists = await db.query(
      'SELECT id FROM component_definitions WHERE type_key = $1 LIMIT 1',
      [comp.type_key]
    );
    if (exists.rows.length === 0) {
      await db.query(
        `INSERT INTO component_definitions (type_key, label, default_placeholder, default_options, is_active)
         VALUES ($1, $2, $3, $4::jsonb, TRUE)`,
        [comp.type_key, comp.label, comp.default_placeholder, JSON.stringify(comp.default_options)]
      );
    }
  }
}

async function seedDatabase() {
  await migrateDatabase();
  await syncDefaultComponents();

  const existingAdmin = await db.query(
    "SELECT id FROM users WHERE role = 'superadmin' LIMIT 1"
  );

  if (existingAdmin.rows.length > 0) {
    return;
  }

  console.log('Seeding initial superadmin and demo tenant...');

  const adminHash = bcrypt.hashSync('admin123', 10);
  await db.query(
    `INSERT INTO users (email, password_hash, full_name, role, company_id)
     VALUES ($1, $2, $3, 'superadmin', NULL)`,
    ['admin@platform.com', adminHash, 'Platform Superadmin']
  );

  const companyRes = await db.query(
    `INSERT INTO companies (name, industry) VALUES ($1, $2) RETURNING id`,
    ['Acme Technologies', 'Software & Cloud']
  );
  const companyId = companyRes.rows[0].id;

  const employerHash = bcrypt.hashSync('employer123', 10);
  await db.query(
    `INSERT INTO users (email, password_hash, full_name, role, company_id)
     VALUES ($1, $2, $3, 'employer', $4)`,
    ['hr@acme.com', employerHash, 'Acme HR Lead', companyId]
  );

  const employeeHash = bcrypt.hashSync('employee123', 10);
  const emp1 = await db.query(
    `INSERT INTO users (email, password_hash, full_name, role, company_id)
     VALUES ($1, $2, $3, 'employee', $4) RETURNING id`,
    ['alice@acme.com', employeeHash, 'Alice Johnson', companyId]
  );
  const emp2 = await db.query(
    `INSERT INTO users (email, password_hash, full_name, role, company_id)
     VALUES ($1, $2, $3, 'employee', $4) RETURNING id`,
    ['bob@acme.com', employeeHash, 'Bob Smith', companyId]
  );

  const sampleSchema = [
    {
      id: 'q_dept',
      type_key: 'select',
      label: 'Which department do you work in?',
      placeholder: 'Choose department',
      required: true,
      options: ['Engineering', 'Product', 'Design', 'Operations'],
    },
    {
      id: 'q_satisfaction',
      type_key: 'rating',
      label: 'Overall Workplace Satisfaction (1-5)',
      placeholder: '',
      required: true,
      options: ['1', '2', '3', '4', '5'],
    },
    {
      id: 'q_perks',
      type_key: 'checkbox',
      label: 'Which benefits do you value most?',
      placeholder: '',
      required: false,
      options: ['Remote Work', 'Health Benefits', 'Learning Budget', 'Flexible Hours'],
    },
    {
      id: 'q_notes',
      type_key: 'textarea',
      label: 'Suggestions for leadership',
      placeholder: 'Share your thoughts...',
      required: false,
      options: [],
    },
  ];

  const formRes = await db.query(
    `INSERT INTO forms (company_id, title, description, schema, is_active, share_token)
     VALUES ($1, $2, $3, $4::jsonb, TRUE, $5) RETURNING id`,
    [
      companyId,
      'Q4 Employee Engagement Pulse',
      'Confidential internal survey for Acme Technologies team members.',
      JSON.stringify(sampleSchema),
      generateShareToken(),
    ]
  );
  const formId = formRes.rows[0].id;

  await db.query(
    `INSERT INTO form_responses (form_id, company_id, employee_id, answers, submitted_at)
     VALUES 
     ($1, $2, $3, $4::jsonb, NOW() - INTERVAL '2 days'),
     ($1, $2, $5, $6::jsonb, NOW() - INTERVAL '1 day')`,
    [
      formId,
      companyId,
      emp1.rows[0].id,
      JSON.stringify({
        q_dept: 'Engineering',
        q_satisfaction: '5',
        q_perks: ['Remote Work', 'Learning Budget'],
        q_notes: 'Great sprint velocity this quarter.',
      }),
      emp2.rows[0].id,
      JSON.stringify({
        q_dept: 'Product',
        q_satisfaction: '4',
        q_perks: ['Flexible Hours', 'Health Benefits'],
        q_notes: 'More cross-team syncs would be helpful.',
      }),
    ]
  );

  console.log('Database seeding complete.');
}

module.exports = { seedDatabase, generateShareToken };