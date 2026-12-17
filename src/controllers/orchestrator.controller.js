const orchestratorService = require('../services/orchestrator.service');

function health(req, res) {
    res.status(200).json({
        status: 'ok',
        service: 'orchestrator-service'
    });
}

// Código de error del servicio -> código HTTP (contrato)
const HTTP_POR_CODIGO = {
    BAD_GATEWAY: 502,      // acquisition o prediction han devuelto un error
    GATEWAY_TIMEOUT: 504   // el flujo ha tardado demasiado
};

async function createExecution(req, res) {

    try {

        // Ejecutar el flujo completo (Fase 1 + Fase 2)
        const result = await orchestratorService.runExecution();

        // Respuesta compacta para el frontend (contrato: 200 OK)
        res.status(200).json(result);

    } catch (error) {

        const status = HTTP_POR_CODIGO[error.code];

        if (status) {
            console.warn(`[${error.correlationId || '-'}] ${status}: ${error.message}`);
            return res.status(status).json({
                message: error.message
            });
        }

        // Error inesperado en el propio orquestador
        console.error(error);

        res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = {
    health,
    createExecution
};