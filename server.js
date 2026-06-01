// =====================================================
// PRODE MUNDIAL 2026 - BACKEND COMPLETO
// Node.js + Express + SQLite
// =====================================================

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const SECRET_KEY = 'prode-mundial-2026-secret-key-super-segura';

// ===== MIDDLEWARE =====
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// ===== BASE DE DATOS =====
const db = new sqlite3.Database('./prode.db', (err) => {
    if (err) console.error('❌ Error BD:', err);
    else console.log('✅ Base de datos conectada');
});

db.configure('busyTimeout', 10000);

// ===== INICIALIZAR TABLAS =====
function initDB() {
    db.serialize(() => {
        db.run(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                username TEXT UNIQUE NOT NULL,
                puntos_totales INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS grupos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                descripcion TEXT,
                creador_id INTEGER NOT NULL,
                codigo_invitacion TEXT UNIQUE NOT NULL,
                estado TEXT DEFAULT 'activo',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(creador_id) REFERENCES usuarios(id) ON DELETE CASCADE
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS miembros_grupo (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                grupo_id INTEGER NOT NULL,
                usuario_id INTEGER NOT NULL,
                rol TEXT DEFAULT 'participante',
                puntos_grupo INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(grupo_id, usuario_id),
                FOREIGN KEY(grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
                FOREIGN KEY(usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS partidos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                grupo_id INTEGER NOT NULL,
                equipo_local TEXT NOT NULL,
                equipo_visitante TEXT NOT NULL,
                fecha_hora TEXT NOT NULL,
                goles_local INTEGER,
                goles_visitante INTEGER,
                estado TEXT DEFAULT 'pendiente',
                fase TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(grupo_id) REFERENCES grupos(id) ON DELETE CASCADE
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS pronosticos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                grupo_id INTEGER NOT NULL,
                usuario_id INTEGER NOT NULL,
                partido_id INTEGER NOT NULL,
                pred_goles_local INTEGER NOT NULL,
                pred_goles_visitante INTEGER NOT NULL,
                puntos_ganados INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(grupo_id, usuario_id, partido_id),
                FOREIGN KEY(grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
                FOREIGN KEY(usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
                FOREIGN KEY(partido_id) REFERENCES partidos(id) ON DELETE CASCADE
            )
        `);

        console.log('✅ Tablas creadas correctamente');
        insertarPartidosMundial();
    });
}

// ===== INSERTAR PARTIDOS =====
function insertarPartidosMundial() {
    db.run(`INSERT OR IGNORE INTO grupos (id, nombre, descripcion, creador_id, codigo_invitacion, estado)
            VALUES (1, 'PARTIDOS MUNDIAL', 'Partidos', 1, 'MUNDIAL2026', 'activo')`);

    const partidos = [
        ['México', 'Canadá', '2026-06-02T15:00:00Z', 'Grupo A'],
        ['Marruecos', 'Camerún', '2026-06-02T19:00:00Z', 'Grupo A'],
        ['Canadá', 'Camerún', '2026-06-06T15:00:00Z', 'Grupo A'],
        ['México', 'Marruecos', '2026-06-06T20:00:00Z', 'Grupo A'],
        ['Camerún', 'México', '2026-06-10T19:00:00Z', 'Grupo A'],
        ['Canadá', 'Marruecos', '2026-06-10T19:00:00Z', 'Grupo A'],
        ['España', 'Costa Rica', '2026-06-02T18:00:00Z', 'Grupo B'],
        ['Brasil', 'Paraguay', '2026-06-03T19:00:00Z', 'Grupo B'],
        ['Costa Rica', 'Paraguay', '2026-06-07T15:00:00Z', 'Grupo B'],
        ['España', 'Brasil', '2026-06-07T20:00:00Z', 'Grupo B'],
        ['Paraguay', 'España', '2026-06-11T19:00:00Z', 'Grupo B'],
        ['Costa Rica', 'Brasil', '2026-06-11T19:00:00Z', 'Grupo B'],
        ['Alemania', 'Nueva Zelanda', '2026-06-02T21:00:00Z', 'Grupo C'],
        ['Japón', 'Chile', '2026-06-03T15:00:00Z', 'Grupo C'],
        ['Chile', 'Nueva Zelanda', '2026-06-07T18:00:00Z', 'Grupo C'],
        ['Alemania', 'Japón', '2026-06-08T17:00:00Z', 'Grupo C'],
        ['Nueva Zelanda', 'Alemania', '2026-06-12T15:00:00Z', 'Grupo C'],
        ['Japón', 'Chile', '2026-06-12T19:00:00Z', 'Grupo C'],
        ['Francia', 'Países Bajos', '2026-06-03T18:00:00Z', 'Grupo D'],
        ['Senegal', 'Dinamarca', '2026-06-03T21:00:00Z', 'Grupo D'],
        ['Dinamarca', 'Túnez', '2026-06-07T21:00:00Z', 'Grupo D'],
        ['Francia', 'Senegal', '2026-06-08T20:00:00Z', 'Grupo D'],
        ['Túnez', 'Francia', '2026-06-12T19:00:00Z', 'Grupo D'],
        ['Dinamarca', 'Países Bajos', '2026-06-12T19:00:00Z', 'Grupo D'],
        ['Argentina', 'Paraguay', '2026-06-04T19:00:00Z', 'Grupo E'],
        ['Colombia', 'Grecia', '2026-06-04T15:00:00Z', 'Grupo E'],
        ['Grecia', 'Paraguay', '2026-06-08T15:00:00Z', 'Grupo E'],
        ['Argentina', 'Colombia', '2026-06-08T23:00:00Z', 'Grupo E'],
        ['Paraguay', 'Argentina', '2026-06-12T19:00:00Z', 'Grupo E'],
        ['Grecia', 'Colombia', '2026-06-12T19:00:00Z', 'Grupo E'],
        ['Bélgica', 'Canadá', '2026-06-04T21:00:00Z', 'Grupo F'],
        ['Marruecos', 'Croacia', '2026-06-05T19:00:00Z', 'Grupo F'],
        ['Canadá', 'Croacia', '2026-06-09T15:00:00Z', 'Grupo F'],
        ['Bélgica', 'Marruecos', '2026-06-09T21:00:00Z', 'Grupo F'],
        ['Croacia', 'Bélgica', '2026-06-13T15:00:00Z', 'Grupo F'],
        ['Canadá', 'Marruecos', '2026-06-13T19:00:00Z', 'Grupo F'],
        ['Suiza', 'Hungría', '2026-06-05T15:00:00Z', 'Grupo G'],
        ['Escocia', 'Uruguay', '2026-06-05T20:00:00Z', 'Grupo G'],
        ['Hungría', 'Uruguay', '2026-06-09T18:00:00Z', 'Grupo G'],
        ['Suiza', 'Escocia', '2026-06-09T19:00:00Z', 'Grupo G'],
        ['Uruguay', 'Suiza', '2026-06-13T19:00:00Z', 'Grupo G'],
        ['Hungría', 'Escocia', '2026-06-13T19:00:00Z', 'Grupo G'],
        ['Portugal', 'Eslovenia', '2026-06-05T21:00:00Z', 'Grupo H'],
        ['Bolivia', 'Ghana', '2026-06-06T18:00:00Z', 'Grupo H'],
        ['Ghana', 'Portugal', '2026-06-10T15:00:00Z', 'Grupo H'],
        ['Bolivia', 'Eslovenia', '2026-06-10T20:00:00Z', 'Grupo H'],
        ['Eslovenia', 'Bolivia', '2026-06-14T15:00:00Z', 'Grupo H'],
        ['Ghana', 'Eslovenia', '2026-06-14T19:00:00Z', 'Grupo H'],
        ['Italia', 'Ecuador', '2026-06-06T21:00:00Z', 'Grupo I'],
        ['Irán', 'Vietnam', '2026-06-07T19:00:00Z', 'Grupo I'],
        ['Vietnam', 'Ecuador', '2026-06-11T15:00:00Z', 'Grupo I'],
        ['Italia', 'Irán', '2026-06-11T21:00:00Z', 'Grupo I'],
        ['Ecuador', 'Italia', '2026-06-15T19:00:00Z', 'Grupo I'],
        ['Vietnam', 'Irán', '2026-06-15T19:00:00Z', 'Grupo I'],
        ['Inglaterra', 'Serbia', '2026-06-08T19:00:00Z', 'Grupo J'],
        ['Tailandia', 'Panamá', '2026-06-08T21:00:00Z', 'Grupo J'],
        ['Panamá', 'Serbia', '2026-06-12T15:00:00Z', 'Grupo J'],
        ['Inglaterra', 'Tailandia', '2026-06-12T20:00:00Z', 'Grupo J'],
        ['Serbia', 'Inglaterra', '2026-06-16T15:00:00Z', 'Grupo J'],
        ['Panamá', 'Tailandia', '2026-06-16T19:00:00Z', 'Grupo J'],
        ['Países Bajos', 'Senegal', '2026-06-09T17:00:00Z', 'Grupo K'],
        ['Kazajstán', 'Uzbekistán', '2026-06-09T20:00:00Z', 'Grupo K'],
        ['Uzbekistán', 'Senegal', '2026-06-13T15:00:00Z', 'Grupo K'],
        ['Países Bajos', 'Kazajstán', '2026-06-13T18:00:00Z', 'Grupo K'],
        ['Senegal', 'Países Bajos', '2026-06-17T19:00:00Z', 'Grupo K'],
        ['Uzbekistán', 'Kazajstán', '2026-06-17T19:00:00Z', 'Grupo K'],
        ['Corea del Sur', 'China', '2026-06-10T18:00:00Z', 'Grupo L'],
        ['Perú', 'Uruguay', '2026-06-10T21:00:00Z', 'Grupo L'],
        ['Uruguay', 'China', '2026-06-14T18:00:00Z', 'Grupo L'],
        ['Corea del Sur', 'Perú', '2026-06-14T21:00:00Z', 'Grupo L'],
        ['China', 'Corea del Sur', '2026-06-17T15:00:00Z', 'Grupo L'],
        ['Uruguay', 'Perú', '2026-06-17T19:00:00Z', 'Grupo L'],
    ];

    partidos.forEach(([local, visitante, fecha, fase]) => {
        db.run(
            `INSERT OR IGNORE INTO partidos (grupo_id, equipo_local, equipo_visitante, fecha_hora, fase, estado)
             VALUES (1, ?, ?, ?, ?, 'pendiente')`,
            [local, visitante, fecha, fase]
        );
    });

    setTimeout(() => console.log(`✅ Partidos insertados`), 500);
}

// ===== AUTH =====

app.post('/api/auth/register', (req, res) => {
    const { email, password, username } = req.body;
    if (!email || !password || !username) return res.status(400).json({ error: 'Faltan campos' });

    const hashedPassword = bcrypt.hashSync(password, 10);
    db.run(`INSERT INTO usuarios (email, password, username) VALUES (?, ?, ?)`,
        [email, hashedPassword, username],
        function(err) {
            if (err) return res.status(400).json({ error: 'Error: ' + err.message });
            const token = jwt.sign({ id: this.lastID, email }, SECRET_KEY, { expiresIn: '30d' });
            res.json({ success: true, token, userId: this.lastID, username });
        }
    );
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email y password requeridos' });

    db.get(`SELECT id, email, password, username FROM usuarios WHERE email = ?`,
        [email],
        (err, user) => {
            if (err || !user) return res.status(400).json({ error: 'Usuario no encontrado' });
            if (!bcrypt.compareSync(password, user.password)) return res.status(400).json({ error: 'Contraseña incorrecta' });

            const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: '30d' });
            res.json({ success: true, token, userId: user.id, username: user.username });
        }
    );
});

// ===== MIDDLEWARE TOKEN =====

function verificarToken(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token requerido' });

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.userId = decoded.id;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Token inválido' });
    }
}

// ===== GRUPOS =====

app.post('/api/grupos', verificarToken, (req, res) => {
    const { nombre, descripcion } = req.body;
    const usuarioId = req.userId;
    const codigo = Math.random().toString(36).substring(2, 10).toUpperCase();

    db.run(`INSERT INTO grupos (nombre, descripcion, creador_id, codigo_invitacion)
            VALUES (?, ?, ?, ?)`,
        [nombre, descripcion, usuarioId, codigo],
        function(err) {
            if (err) return res.status(400).json({ error: 'Error' });

            const grupoId = this.lastID;
            db.run(`INSERT INTO miembros_grupo (grupo_id, usuario_id, rol) VALUES (?, ?, 'admin')`,
                [grupoId, usuarioId]);

            db.all(`SELECT equipo_local, equipo_visitante, fecha_hora, fase FROM partidos WHERE grupo_id = 1`,
                (err, partidos) => {
                    if (partidos) {
                        partidos.forEach(p => {
                            db.run(`INSERT INTO partidos (grupo_id, equipo_local, equipo_visitante, fecha_hora, fase, estado)
                                    VALUES (?, ?, ?, ?, ?, 'pendiente')`,
                                [grupoId, p.equipo_local, p.equipo_visitante, p.fecha_hora, p.fase]);
                        });
                    }
                });

            res.json({ success: true, grupoId, codigo });
        }
    );
});

app.get('/api/grupos', verificarToken, (req, res) => {
    db.all(`SELECT DISTINCT g.* FROM grupos g
            JOIN miembros_grupo mg ON g.id = mg.grupo_id
            WHERE mg.usuario_id = ? AND g.id != 1`,
        [req.userId],
        (err, grupos) => {
            if (err) return res.status(400).json({ error: 'Error' });
            res.json(grupos || []);
        }
    );
});

app.post('/api/grupos/unirse', verificarToken, (req, res) => {
    const { codigo } = req.body;
    db.get(`SELECT id FROM grupos WHERE codigo_invitacion = ? AND id != 1`,
        [codigo.toUpperCase()],
        (err, grupo) => {
            if (!grupo) return res.status(400).json({ error: 'Código inválido' });

            db.run(`INSERT INTO miembros_grupo (grupo_id, usuario_id) VALUES (?, ?)`,
                [grupo.id, req.userId],
                (err) => {
                    if (err) return res.status(400).json({ error: 'Ya eres miembro' });
                    res.json({ success: true, grupoId: grupo.id });
                }
            );
        }
    );
});

// ===== PARTIDOS =====

app.get('/api/grupos/:grupoId/partidos', verificarToken, (req, res) => {
    db.all(`SELECT * FROM partidos WHERE grupo_id = ? ORDER BY fecha_hora`,
        [req.params.grupoId],
        (err, partidos) => {
            if (err) return res.status(400).json({ error: 'Error' });
            res.json(partidos || []);
        }
    );
});

// ===== PRONÓSTICOS =====

app.post('/api/pronosticos', verificarToken, (req, res) => {
    const { grupoId, partidoId, pred_goles_local, pred_goles_visitante } = req.body;
    db.run(`INSERT OR REPLACE INTO pronosticos (grupo_id, usuario_id, partido_id, pred_goles_local, pred_goles_visitante)
            VALUES (?, ?, ?, ?, ?)`,
        [grupoId, req.userId, partidoId, pred_goles_local, pred_goles_visitante],
        (err) => {
            if (err) return res.status(400).json({ error: 'Error' });
            res.json({ success: true });
        }
    );
});

app.get('/api/grupos/:grupoId/mis-pronosticos', verificarToken, (req, res) => {
    db.all(`SELECT * FROM pronosticos WHERE grupo_id = ? AND usuario_id = ?`,
        [req.params.grupoId, req.userId],
        (err, pronosticos) => {
            if (err) return res.status(400).json({ error: 'Error' });
            res.json(pronosticos || []);
        }
    );
});

// ===== RANKING =====

app.get('/api/grupos/:grupoId/ranking', (req, res) => {
    db.all(`SELECT u.id, u.username, mg.puntos_grupo
            FROM miembros_grupo mg
            JOIN usuarios u ON mg.usuario_id = u.id
            WHERE mg.grupo_id = ?
            ORDER BY mg.puntos_grupo DESC`,
        [req.params.grupoId],
        (err, ranking) => {
            if (err) return res.status(400).json({ error: 'Error' });
            res.json(ranking || []);
        }
    );
});

// ===== INICIAR =====

initDB();

const server = app.listen(PORT, () => {
    console.log('');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║    🏆 PRODE MUNDIAL 2026 INICIADO 🏆    ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');
    console.log('🚀 http://localhost:' + PORT);
    console.log('');
    console.log('Presiona CTRL+C para detener');
    console.log('');
});

process.on('SIGINT', () => {
    console.log('\n✋ Cerrando...');
    server.close(() => {
        db.close();
        console.log('✅ Detenido');
        process.exit(0);
    });
});
