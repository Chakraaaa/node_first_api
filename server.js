require('dotenv').config({ quiet: true });

const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const authMiddleware = require('./authMiddleware');

const app = express();
const statuses = ['todo', 'in_progress', 'done'];
const taskColumns = 'id, title, description, status, user_id';

app.use('/tasks', authMiddleware);
app.use(express.json({ limit: '512kb' }));

app.get('/', (req, res) => {
    res.send('Welcome to Task Manager API');
});

function readCredentials(body) {
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = body?.password;
    if (!username || Array.from(username).length > 50 ||
        typeof password !== 'string' || password.length < 6 ||
        Buffer.byteLength(password, 'utf8') > 72) {
        return null;
    }
    return { username, password };
}

app.post('/signup', async (req, res) => {
    const credentials = readCredentials(req.body);
    if (!credentials) {
        return res.status(400).json({ error: 'Username de 1 à 50 caractères et mot de passe de 6 caractères minimum, limité à 72 octets.' });
    }

    const { username, password } = credentials;
    const hash = await bcrypt.hash(password, 10);
    try {
        const [result] = await pool.execute(
            'INSERT INTO users (username, password_hash) VALUES (?, ?)',
            [username, hash]
        );
        res.status(201).json({ id: result.insertId, username });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Username déjà utilisé.' });
        }
        throw error;
    }
});

app.post('/login', async (req, res) => {
    const credentials = readCredentials(req.body);
    if (!credentials) {
        return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    const { username, password } = credentials;
    const [[user]] = await pool.execute(
        'SELECT id, username, password_hash FROM users WHERE username = ?',
        [username]
    );
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: 'Identifiants incorrects.' });
    }

    const token = jwt.sign({ userId: user.id, username: user.username }, process.env.JWT_SECRET, {
        expiresIn: '1h'
    });
    res.json({ token });
});

function readTask(body, defaultStatus) {
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const { description = null, status = defaultStatus } = body || {};
    if (!title || Array.from(title).length > 255 || !statuses.includes(status) ||
        (description !== null && (typeof description !== 'string' ||
            Buffer.byteLength(description, 'utf8') > 65535))) {
        return null;
    }
    return { title, description, status };
}

app.param('id', (req, res, next, value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || id < 1 || id > 2147483647) {
        return res.status(400).json({ error: 'Identifiant de tâche invalide.' });
    }
    req.taskId = id;
    next();
});

app.get('/tasks', async (req, res) => {
    const [tasks] = await pool.execute(
        `SELECT ${taskColumns} FROM tasks WHERE user_id = ? ORDER BY id`,
        [req.user.id]
    );
    res.json(tasks);
});

app.post('/tasks', async (req, res) => {
    const task = readTask(req.body, 'todo');
    if (!task) {
        return res.status(400).json({ error: 'Titre, description ou statut invalide.' });
    }

    const userId = req.user.id;
    const [result] = await pool.execute(
        'INSERT INTO tasks (title, description, status, user_id) VALUES (?, ?, ?, ?)',
        [task.title, task.description, task.status, userId]
    );
    res.status(201).json({ id: result.insertId, ...task, user_id: userId });
});

app.get('/tasks/:id', async (req, res) => {
    const [[task]] = await pool.execute(
        `SELECT ${taskColumns} FROM tasks WHERE id = ? AND user_id = ?`,
        [req.taskId, req.user.id]
    );
    if (!task) {
        return res.status(404).json({ error: 'Tâche introuvable.' });
    }
    res.json(task);
});

app.put('/tasks/:id', async (req, res) => {
    const task = readTask(req.body);
    if (!task) {
        return res.status(400).json({ error: 'Titre, description ou statut invalide.' });
    }

    // mysql2 compte les lignes correspondantes, même si les valeurs sont identiques.
    const [result] = await pool.execute(
        'UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ? AND user_id = ?',
        [task.title, task.description, task.status, req.taskId, req.user.id]
    );
    if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Tâche introuvable.' });
    }
    res.json({ id: req.taskId, ...task, user_id: req.user.id });
});

app.delete('/tasks/:id', async (req, res) => {
    const [result] = await pool.execute(
        'DELETE FROM tasks WHERE id = ? AND user_id = ?',
        [req.taskId, req.user.id]
    );
    if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Tâche introuvable.' });
    }
    res.status(204).end();
});

app.use((error, req, res, next) => {
    if (error.status >= 400 && error.status < 500) {
        return res.status(400).json({ error: 'Requête invalide.' });
    }
    console.error(error.code || error.name);
    res.status(500).json({ error: 'Erreur interne du serveur.' });
});

if (require.main === module) {
    if (!process.env.JWT_SECRET?.trim()) {
        throw new Error('Renseignez JWT_SECRET dans le fichier .env.');
    }
    app.listen(3000, () => {
        console.log('Serveur Express démarré sur le port 3000');
    });
}

module.exports = app;
