const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { generateShareToken } = require('../seed');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Strictly scoped to authenticated Employer & their own company_id
router.use(authenticate, authorizeRoles('employer'));

// Fetch active components configured by Superadmin
router.get('/components', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM component_definitions WHERE is_active = TRUE ORDER BY id ASC'
    );
    res.json({ components: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load form components' });
  }
});

// List forms belonging ONLY to this employer's company
router.get('/forms', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT f.*, COUNT(r.id)::int AS response_count
       FROM forms f
       LEFT JOIN form_responses r ON r.form_id = f.id
       WHERE f.company_id = $1
       GROUP BY f.id
       ORDER BY f.created_at DESC`,
      [req.user.company_id]
    );
    res.json({ forms: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load forms' });
  }
});

// Create a new form for this company
router.post('/forms', async (req, res) => {
  try {
    const { title, description, schema, is_active } = req.body;
    if (!title || !Array.isArray(schema) || schema.length === 0) {
      return res.status(400).json({ error: 'Form title and at least one field are required' });
    }

    const result = await db.query(
      `INSERT INTO forms (company_id, title, description, schema, is_active, share_token)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)
       RETURNING *`,
      [
        req.user.company_id,
        title.trim(),
        description ? description.trim() : '',
        JSON.stringify(schema),
        is_active !== false,
        generateShareToken(),
      ]
    );
    res.status(201).json({ form: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create form' });
  }
});

// Update existing form (enforcing company_id ownership)
router.put('/forms/:id', async (req, res) => {
  try {
    const { title, description, schema, is_active } = req.body;
    const result = await db.query(
      `UPDATE forms
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           schema = COALESCE($3::jsonb, schema),
           is_active = COALESCE($4, is_active)
       WHERE id = $5 AND company_id = $6
       RETURNING *`,
      [
        title,
        description,
        schema ? JSON.stringify(schema) : null,
        typeof is_active === 'boolean' ? is_active : null,
        req.params.id,
        req.user.company_id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found in your company' });
    }
    res.json({ form: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update form' });
  }
});

// Delete form (enforcing company_id ownership)
router.delete('/forms/:id', async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM forms WHERE id = $1 AND company_id = $2 RETURNING id',
      [req.params.id, req.user.company_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found in your company' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete form' });
  }
});

// Get responses & analytics data for a specific form owned by this company
router.get('/forms/:id/responses', async (req, res) => {
  try {
    const formRes = await db.query(
      'SELECT * FROM forms WHERE id = $1 AND company_id = $2',
      [req.params.id, req.user.company_id]
    );
    if (formRes.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found or unauthorized' });
    }

    const responsesRes = await db.query(
      `SELECT r.id, r.answers, r.submitted_at, u.full_name AS employee_name, u.email AS employee_email
       FROM form_responses r
       LEFT JOIN users u ON u.id = r.employee_id
       WHERE r.form_id = $1 AND r.company_id = $2
       ORDER BY r.submitted_at DESC`,
      [req.params.id, req.user.company_id]
    );

    res.json({
      form: formRes.rows[0],
      responses: responsesRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

// Manage Employees strictly within this company
router.get('/employees', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email, full_name, created_at
       FROM users
       WHERE company_id = $1 AND role = 'employee'
       ORDER BY created_at DESC`,
      [req.user.company_id]
    );
    res.json({ employees: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load employees' });
  }
});

router.post('/employees', async (req, res) => {
  try {
    const { full_name, email, password } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = await db.query(
      `INSERT INTO users (email, password_hash, full_name, role, company_id)
       VALUES ($1, $2, $3, 'employee', $4)
       RETURNING id, email, full_name, created_at`,
      [email.trim().toLowerCase(), hash, full_name.trim(), req.user.company_id]
    );
    res.status(201).json({ employee: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email is already registered' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

module.exports = router;