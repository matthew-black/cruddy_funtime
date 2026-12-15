const express = require('express');
const pool = require('../modules/pool.js');

const router = express.Router();


// GET /us - - - - - - - -  Read all the people.
router.get('/', (req, res) => {
  pool.query('SELECT * FROM us ORDER BY id')
    .then((dbResult) => {
      res.send(dbResult.rows);
    })
    .catch((dbError) => {
      console.log('GET /us failed:', dbError);
      res.sendStatus(500);
    });
});

// POST /us - - - - - - - - Create one person.
router.post('/', (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (name === '') {
    res.sendStatus(400);
    return;
  }

  const sqlText = 'INSERT INTO us (name) VALUES ($1)';
  const sqlValues = [name];

  pool.query(sqlText, sqlValues)
    .then((dbResult) => {
      res.sendStatus(201);
    })
    .catch((dbError) => {
      console.log('POST /us failed:', dbError);
      res.sendStatus(500);
    });
});

// PUT /us/:id - - - - - -  Flip one person's ishungry value.
router.put('/:id', (req, res) => {
  const sqlText = 'UPDATE us SET ishungry = NOT ishungry WHERE id = $1';
  const sqlValues = [req.params.id];

  pool.query(sqlText, sqlValues)
    .then((dbResult) => {
      res.sendStatus(dbResult.rowCount === 0 ? 404 : 200);
    })
    .catch((dbError) => {
      console.log('PUT /us/:id failed:', dbError);
      res.sendStatus(500);
    });
});

// PUT /us/:id/name - - -  Change one person's name.
router.put('/:id/name', (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (name === '') {
    res.sendStatus(400);
    return;
  }

  const sqlText = 'UPDATE us SET name = $1 WHERE id = $2';
  const sqlValues = [name, req.params.id];

  pool.query(sqlText, sqlValues)
    .then((dbResult) => {
      res.sendStatus(dbResult.rowCount === 0 ? 404 : 200);
    })
    .catch((dbError) => {
      console.log('PUT /us/:id/name failed:', dbError);
      res.sendStatus(500);
    });
});

// DELETE /us/:id - - - - - Delete one person.
router.delete('/:id', (req, res) => {
  const sqlText = 'DELETE FROM us WHERE id = $1';
  const sqlValues = [req.params.id];

  pool.query(sqlText, sqlValues)
    .then((dbResult) => {
      res.sendStatus(dbResult.rowCount === 0 ? 404 : 200);
    })
    .catch((dbError) => {
      console.log('DELETE /us/:id failed:', dbError);
      res.sendStatus(500);
    });
});


module.exports = router;
