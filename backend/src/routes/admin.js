const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('superadmin'));

// List all companies with metrics
router.get('/companies', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        c.id,
        c.name,
        c.industry,
        c.created_at,
        COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'employer') AS employer_count,
        COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'employee') AS employee_count,
        COUNT(DISTINCT f.id) AS form_count,
        COUNT(DISTINCT r.id) AS response_count
      FROM companies c
      LEFT JOIN users u ON u.company_id = c.id
      LEFT JOIN forms f ON f.company_id = c.id
      LEFT JOIN form_responses r ON r.company_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);
    res.json({ companies: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load companies' });
  }
});

// Create a company + its primary employer login
router.post('/companies', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { companyName, industry, employerName, employerEmail, employerPassword } = req.body;
    if (!companyName || !employerName || !employerEmail || !employerPassword) {
      return res.status(400).json({ error: 'All company and employer login fields are required' });
    }

    await client.query('BEGIN');

    const companyRes = await client.query(
      'INSERT INTO companies (name, industry) VALUES ($1, $2) RETURNING *',
      [companyName.trim(), industry ? industry.trim() : 'General']
    );
    const company = companyRes.rows[0];

    const passwordHash = bcrypt.hashSync(employerPassword, 10);
    const userRes = await client.query(
      `INSERT INTO users (email, password_hash, full_name, role, company_id)
       VALUES ($1, $2, $3, 'employer', $4)
       RETURNING id, email, full_name, role, company_id`,
      [employerEmail.trim().toLowerCase(), passwordHash, employerName.trim(), company.id]
    );

    await client.query('COMMIT');
    res.status(201).json({ company, employer: userRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A user with that email already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to create company' });
  } finally {
    client.release();
  }
});

router.delete('/companies/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM companies WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

// Manage global form components available to employers
router.get('/components', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM component_definitions ORDER BY id ASC');
    res.json({ components: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load components' });
  }
});

router.post('/components', async (req, res) => {
  try {
    const { type_key, label, default_placeholder, default_options } = req.body;
    const allowedTypes = [
      'text',
      'textarea',
      'number',
      'select',
      'radio',
      'checkbox',
      'rating',
      'date',
      'boolean',
      'nps',
      'slider',
      'email',
      'time',
      'url',
    ];
    if (!type_key || !allowedTypes.includes(type_key) || !label) {
      return res.status(400).json({ error: 'Valid base component type and label are required' });
    }

    const result = await db.query(
      `INSERT INTO component_definitions (type_key, label, default_placeholder, default_options, is_active)
       VALUES ($1, $2, $3, $4::jsonb, TRUE) RETURNING *`,
      [
        type_key,
        label.trim(),
        default_placeholder || '',
        JSON.stringify(Array.isArray(default_options) ? default_options : []),
      ]
    );
    res.status(201).json({ component: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create component' });
  }
});

router.put('/components/:id', async (req, res) => {
  try {
    const { label, default_placeholder, default_options, is_active } = req.body;
    const result = await db.query(
      `UPDATE component_definitions
       SET label = COALESCE($1, label),
           default_placeholder = COALESCE($2, default_placeholder),
           default_options = COALESCE($3::jsonb, default_options),
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING *`,
      [
        label,
        default_placeholder,
        default_options ? JSON.stringify(default_options) : null,
        typeof is_active === 'boolean' ? is_active : null,
        req.params.id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Component not found' });
    }
    res.json({ component: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update component' });
  }
});

router.delete('/components/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM component_definitions WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete component' });
  }
});

module.exports = router;