require('dotenv').config();

const app = require('./src/app');

const PORT = process.env.PORT || 8080;

// El orquestador no tiene base de datos ni modelo:
// solo arranca el servidor HTTP.
app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
    console.log('ACQUISITION_URL =', process.env.ACQUISITION_URL || 'http://localhost:3001/samples');
    console.log('PREDICTION_URL  =', process.env.PREDICTION_URL || 'http://localhost:3002/predictions');
});