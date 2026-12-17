const { randomUUID } = require('crypto');

// Direcciones de los otros microservicios. Llegan por variables de entorno:
// en local apuntan a localhost; en Docker Compose, al nombre del servicio.
const ACQUISITION_URL = process.env.ACQUISITION_URL || 'http://localhost:3001/samples';
const PREDICTION_URL = process.env.PREDICTION_URL || 'http://localhost:3002/predictions';

// Tiempo máximo de espera para cada llamada
const TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 15000);

// Crear un error con un código que el controlador traduce a código HTTP
function crearError(mensaje, code, correlationId) {
    const error = new Error(mensaje);
    error.code = code;
    error.correlationId = correlationId;
    return error;
}

// Hacer un POST con JSON a otro microservicio y devolver el JSON de respuesta
async function postJson(url, body, nombreServicio, correlationId) {

    let response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
    } catch (error) {
        if (error.name === 'TimeoutError') {
            throw crearError(`${nombreServicio} no responde a tiempo`, 'GATEWAY_TIMEOUT', correlationId);
        }
        // Servicio caído, nombre que no resuelve, conexión rechazada...
        throw crearError(`No se pudo conectar con ${nombreServicio}: ${error.message}`, 'BAD_GATEWAY', correlationId);
    }

    // Leer la respuesta (puede no ser JSON si el servicio falla de forma rara)
    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        const detalle = data && (data.message || data.error) ? `: ${data.message || data.error}` : '';
        throw crearError(
            `${nombreServicio} devolvió HTTP ${response.status}${detalle}`,
            'BAD_GATEWAY',
            correlationId
        );
    }

    if (!data) {
        throw crearError(`${nombreServicio} devolvió una respuesta que no es JSON`, 'BAD_GATEWAY', correlationId);
    }

    return data;
}

// Fase 1: pedir una muestra nueva a acquisition-service
async function acquireSample(correlationId) {

    const sample = await postJson(ACQUISITION_URL, {}, 'acquisition-service', correlationId);

    if (!sample.dataId || !Array.isArray(sample.features)) {
        throw crearError('acquisition-service devolvió una muestra incompleta', 'BAD_GATEWAY', correlationId);
    }

    return sample; // { dataId, features, featureCount, createdAt }
}

// Fase 2: pedir la predicción a prediction-service
async function requestPrediction(features, dataId, correlationId) {

    const body = {
        features,
        meta: {
            dataId,
            source: 'orchestrator',
            correlationId
        }
    };

    const result = await postJson(PREDICTION_URL, body, 'prediction-service', correlationId);

    if (!result.predictionId || typeof result.prediction !== 'number') {
        throw crearError('prediction-service devolvió una predicción incompleta', 'BAD_GATEWAY', correlationId);
    }

    return result; // { predictionId, prediction, timestamp, latencyMs }
}

// Flujo completo que se ejecuta al pulsar "Predecir"
async function runExecution() {

    // Identificador para seguir esta ejecución en los logs de los 3 servicios
    const correlationId = randomUUID();

    console.log(`[${correlationId}] Nueva ejecución`);

    // Fase 1: adquisición y preparación de datos
    const { dataId, features } = await acquireSample(correlationId);
    console.log(`[${correlationId}] Muestra ${dataId}:`, features);

    // Fase 2: normalización y predicción
    const { predictionId, prediction, timestamp } =
        await requestPrediction(features, dataId, correlationId);
    console.log(`[${correlationId}] Predicción ${predictionId}: ${prediction}`);

    // Respuesta compacta para el frontend (contrato)
    return {
        dataId,
        predictionId,
        prediction,
        timestamp
    };
}

module.exports = {
    runExecution
};