const express = require('express');
const db = require('../db');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Employees can ONLY see active forms for their own company and submit responses.
// No endpoints exist here to view other employees' responses.
router.use(authenticate, authorizeRoles('employee'));

router.get('/forms', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        f.id,
        f.title,
        f.description,
        f.schema,
        f.created_at,
        EXISTS (
          SELECT 1 FROM form_responses r 
          WHERE r.form_id = f.id AND r.employee_id = $2
        ) AS has_submitted
       FROM forms f
       WHERE f.company_id = $1 AND f.is_active = TRUE
       ORDER BY f.created_at DESC`,
      [req.user.company_id, req.user.id]
    );
    res.json({ forms: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load company forms' });
  }
});

router.post('/forms/:id/submit', async (req, res) => {
  try {
    const { answers } = req.body;
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Valid answers payload is required' });
    }

    // Verify the form belongs strictly to this employee's company and is active
    const formRes = await db.query(
      'SELECT id, schema FROM forms WHERE id = $1 AND company_id = $2 AND is_active = TRUE',
      [req.params.id, req.user.company_id]
    );

    if (formRes.rows.length === 0) {
      return res.status(404).json({ error: 'Form not found or unavailable' });
    }

    const schema = formRes.rows[0].schema || [];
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

    await db.query(
      `INSERT INTO form_responses (form_id, company_id, employee_id, answers)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [req.params.id, req.user.company_id, req.user.id, JSON.stringify(answers)]
    );

    res.status(201).json({ success: true, message: 'Response submitted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

module.exports = router;