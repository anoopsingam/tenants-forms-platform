const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Fetch public form metadata & schema by share token (no login required)
router.get('/forms/:shareToken', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT f.id, f.title, f.description, f.schema, f.is_active, f.share_token, f.company_id,
              c.name AS company_name
       FROM forms f
       JOIN companies c ON c.id = f.company_id
       WHERE f.share_token = $1`,
      [req.params.shareToken]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found or link is invalid' });
    }

    const form = result.rows[0];
    if (!form.is_active) {
      return res
        .status(403)
        .json({ error: 'This form is currently paused and not accepting responses' });
    }

    let linkedEmployee = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        if (decoded.role === 'employee' && decoded.company_id === form.company_id) {
          const empRes = await db.query(
            "SELECT id, full_name, email FROM users WHERE id = $1 AND company_id = $2 AND role = 'employee'",
            [decoded.id, form.company_id]
          );
          if (empRes.rows.length > 0) {
            linkedEmployee = empRes.rows[0];
          }
        }
      } catch {
        // Ignore invalid/expired token for public form viewing
      }
    }

    res.json({
      form: {
        id: form.id,
        title: form.title,
        description: form.description,
        schema: form.schema,
        share_token: form.share_token,
        company_name: form.company_name,
      },
      linkedEmployee,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load shared form' });
  }
});

// Submit a response via a public share token (auto-links employee if signed in to same company)
router.post('/forms/:shareToken/submit', async (req, res) => {
  try {
    const { answers } = req.body;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'Valid answers payload is required' });
    }

    const formRes = await db.query(
      'SELECT id, company_id, schema, is_active FROM forms WHERE share_token = $1',
      [req.params.shareToken]
    );

    if (formRes.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found or link is invalid' });
    }

    const form = formRes.rows[0];
    if (!form.is_active) {
      return res
        .status(403)
        .json({ error: 'This form is currently paused and not accepting responses' });
    }

    const schema = form.schema || [];
    for (const field of schema) {
      if (field.required) {
        const val = answers[field.id];
        const isEmpty =
          val === undefined ||
          val === null ||
          val === '' ||
          (Array.isArray(val) && val.length === 0);
        if (isEmpty) {
          return res.status(400).json({ error: `Field "${field.label}" is required` });
        }
      }
    }

    let employeeId = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        if (decoded.role === 'employee' && decoded.company_id === form.company_id) {
          const empRes = await db.query(
            "SELECT id FROM users WHERE id = $1 AND company_id = $2 AND role = 'employee'",
            [decoded.id, form.company_id]
          );
          if (empRes.rows.length > 0) {
            employeeId = empRes.rows[0].id;
          }
        }
      } catch {
        // Ignore stale token; proceed as anonymous submission
      }
    }

    await db.query(
      `INSERT INTO form_responses (form_id, company_id, employee_id, answers)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [form.id, form.company_id, employeeId, JSON.stringify(answers)]
    );

    res.status(201).json({ success: true, message: 'Response submitted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit form response' });
  }
});

module.exports = router;
