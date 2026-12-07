"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRefreshToken = generateRefreshToken;
exports.hashRefreshToken = hashRefreshToken;
const node_crypto_1 = require("node:crypto");
function generateRefreshToken(sessionId) {
    const secret = (0, node_crypto_1.randomBytes)(32).toString('hex');
    return `${sessionId}.${secret}`;
}
function hashRefreshToken(token) {
    return (0, node_crypto_1.createHash)('sha256').update(token).digest('hex');
}
//# sourceMappingURL=refresh-token.util.js.map