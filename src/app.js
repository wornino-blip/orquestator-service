const express = require('express');
const orchestratorRoutes = require('./routes/orchestrator.routes');

const app = express();

// CORS: permite que la web-ui (que se sirve desde otro puerto)
// pueda llamar a POST /executions desde el navegador.
app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }
    next();
});

// Middleware para interpretar peticiones JSON
app.use(express.json());

// Registrar rutas
app.use('/', orchestratorRoutes);

// Si el body no es un JSON válido, responder 400 en JSON
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'El body no es un JSON válido' });
    }
    next(err);
});

module.exports = app;