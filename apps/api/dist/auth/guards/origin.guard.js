"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OriginGuard = void 0;
const common_1 = require("@nestjs/common");
let OriginGuard = class OriginGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
            return true;
        }
        const origin = request.headers.origin;
        const allowedOrigin = process.env.FRONTEND_ORIGIN;
        if (!allowedOrigin) {
            throw new Error('FRONTEND_ORIGIN is not configured');
        }
        if (!origin) {
            const fetchSite = request.headers['sec-fetch-site'];
            if (fetchSite === 'same-origin' || fetchSite === 'none') {
                return true;
            }
            throw new common_1.ForbiddenException('Origin required');
        }
        if (origin !== allowedOrigin) {
            throw new common_1.ForbiddenException('Origin not allowed');
        }
        return true;
    }
};
exports.OriginGuard = OriginGuard;
exports.OriginGuard = OriginGuard = __decorate([
    (0, common_1.Injectable)()
], OriginGuard);
//# sourceMappingURL=origin.guard.js.map