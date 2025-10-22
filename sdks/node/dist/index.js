"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiMonClient = void 0;
exports.expressMiddleware = expressMiddleware;
const node_fetch_1 = __importDefault(require("node-fetch"));
const on_finished_1 = __importDefault(require("on-finished"));
class ApiMonClient {
    constructor(opts) {
        this.baseUrl = opts.baseUrl ?? 'http://localhost:4000';
        this.apiKey = opts.apiKey;
        this.service = opts.service;
    }
    async send(event) {
        const payload = {
            apiKey: this.apiKey,
            service: this.service,
            timestamp: event.timestamp ?? Date.now(),
            endpoint: event.endpoint,
            method: event.method,
            latencyMs: event.latencyMs,
            statusCode: event.statusCode,
            success: event.success,
            errorMessage: event.errorMessage,
        };
        try {
            await (0, node_fetch_1.default)(`${this.baseUrl}/api/ingest`, {
                method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
            });
        }
        catch { }
    }
}
exports.ApiMonClient = ApiMonClient;
// Express middleware to capture request metrics
function expressMiddleware(opts) {
    const client = new ApiMonClient(opts);
    return function (req, res, next) {
        const start = Date.now();
        (0, on_finished_1.default)(res, (err, resp) => {
            const latencyMs = Date.now() - start;
            const success = !err && resp.statusCode < 500;
            const endpoint = req.route?.path || req.path || req.originalUrl || 'unknown';
            client.send({
                endpoint,
                method: req.method,
                latencyMs,
                statusCode: resp.statusCode,
                success,
                errorMessage: err?.message,
            }).catch(() => void 0);
        });
        next();
    };
}
