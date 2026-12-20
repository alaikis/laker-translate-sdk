/**
 * @alaikis/polyglot-admin-sdk
 * polyglot 用户管理（管理端）REST SDK。
 *
 * 覆盖：用户/角色/权限/租户/成员/邀请/审计/功能开关，以及当前用户信息。
 * 鉴权：构造时传 apiKey（走 api-key-token 头）或 jwtToken（走 Authorization: Bearer）。
 */
export class ApiError extends Error {
    constructor(status, code, message, payload) {
        super(message);
        this.status = status;
        this.code = code;
        this.payload = payload;
        this.name = "ApiError";
    }
}
// ---------- 客户端 ----------
export class LakerAdminClient {
    constructor(opts) {
        var _a;
        if (!opts.baseUrl)
            throw new Error("baseUrl is required");
        this.baseUrl = opts.baseUrl.replace(/\/$/, "");
        this.apiKey = opts.apiKey;
        this.jwtToken = opts.jwtToken;
        this._fetch = (_a = opts.fetch) !== null && _a !== void 0 ? _a : globalThis.fetch;
    }
    buildUrl(path, query) {
        const p = path.startsWith("/") ? path : `/${path}`;
        const url = this.baseUrl + p;
        if (!query)
            return url;
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(query)) {
            if (v !== undefined && v !== null)
                qs.append(k, String(v));
        }
        const s = qs.toString();
        return s ? `${url}?${s}` : url;
    }
    headers(json) {
        const h = {};
        if (json)
            h["Content-Type"] = "application/json";
        if (this.apiKey)
            h["api-key-token"] = this.apiKey;
        if (this.jwtToken)
            h["Authorization"] = `Bearer ${this.jwtToken}`;
        return h;
    }
    async request(method, path, body, query) {
        const init = { method, headers: this.headers(body !== undefined) };
        if (body !== undefined)
            init.body = JSON.stringify(body);
        const resp = await this._fetch(this.buildUrl(path, query), init);
        const text = await resp.text();
        let json;
        try {
            json = text ? JSON.parse(text) : undefined;
        }
        catch {
            json = undefined;
        }
        if (!resp.ok) {
            const env = json;
            throw new ApiError(resp.status, env === null || env === void 0 ? void 0 : env.code, (env === null || env === void 0 ? void 0 : env.msg) || `HTTP ${resp.status}`, json);
        }
        // 统一 envelope：{code,data,...}；code===0 成功
        const env = json;
        if (env && typeof env === "object" && "code" in env) {
            if (env.code !== 0) {
                throw new ApiError(resp.status, env.code, env.msg || "request failed", json);
            }
            return env.data;
        }
        return json;
    }
    // ---------- 用户 ----------
    /** GET /user/me — 当前登录用户信息 */
    getCurrentUser() {
        return this.request("GET", "/user/me");
    }
    /** POST /user/list */
    getUserList(params = {}) {
        return this.request("POST", "/user/list", params);
    }
    /** POST /user/create */
    createUser(data) {
        return this.request("POST", "/user/create", data);
    }
    /** POST /user/update */
    updateUser(data) {
        return this.request("POST", "/user/update", data);
    }
    /** POST /user/delete */
    deleteUser(id) {
        return this.request("POST", "/user/delete", { id });
    }
    // ---------- 角色 / 权限 ----------
    /** GET /user/roles */
    getRoleList() {
        return this.request("GET", "/user/roles");
    }
    /** POST /user/role/create */
    createRole(data) {
        return this.request("POST", "/user/role/create", data);
    }
    /** POST /user/role/update */
    updateRole(data) {
        return this.request("POST", "/user/role/update", data);
    }
    /** POST /user/role/delete */
    deleteRole(id) {
        return this.request("POST", "/user/role/delete", { id });
    }
    /** GET /user/permissions */
    getPermissionList() {
        return this.request("GET", "/user/permissions");
    }
    /** GET /user/role/:id/permissions */
    getRolePermissions(roleId) {
        return this.request("GET", `/user/role/${encodeURIComponent(roleId)}/permissions`);
    }
    /** POST /user/role/permissions */
    saveRolePermissions(roleId, permissions) {
        return this.request("POST", "/user/role/permissions", { role_id: roleId, permissions });
    }
    // ---------- 租户 ----------
    /** GET /tenant/list — platform-admin */
    getTenantList(params = {}) {
        return this.request("POST", "/tenant/list", params);
    }
    /** POST /tenant/update — platform-admin */
    updateTenant(data) {
        return this.request("POST", "/tenant/update", data);
    }
    /** POST /tenant/suspend — platform-admin */
    suspendTenant(id) {
        return this.request("POST", "/tenant/suspend", { id });
    }
    /** POST /tenant/create — 自助创建（owner 强制为本人） */
    createTenant(data = {}) {
        return this.request("POST", "/tenant/create", data);
    }
    /** POST /tenant/create-as — platform-admin 代建 */
    createTenantAs(data) {
        return this.request("POST", "/tenant/create-as", data);
    }
    /** GET /tenant/my — 当前用户所属租户 */
    getMyTenantList() {
        return this.request("GET", "/tenant/my");
    }
    /** POST /tenant/me/update — 更新当前工作区 */
    updateMyTenant(data) {
        return this.request("POST", "/tenant/me/update", data);
    }
    /** POST /tenant/me/delete — 删除当前工作区 */
    deleteMyTenant() {
        return this.request("POST", "/tenant/me/delete");
    }
    /** POST /tenant/me/transfer-owner — 转移所有权 */
    transferMyTenantOwner(data) {
        return this.request("POST", "/tenant/me/transfer-owner", data);
    }
    // ---------- 成员 ----------
    /** POST /tenant/members/ — 成员列表（tenant_id 走请求体） */
    getTenantMembers(params) {
        return this.request("POST", "/tenant/members/", params);
    }
    /** POST /tenant/members/add */
    addTenantMember(data) {
        return this.request("POST", "/tenant/members/add", data);
    }
    /** POST /tenant/members/remove */
    removeTenantMember(data) {
        return this.request("POST", "/tenant/members/remove", data);
    }
    /** POST /tenant/members/change-role */
    changeMemberRole(data) {
        return this.request("POST", "/tenant/members/change-role", data);
    }
    /** POST /tenant/members/leave — 当前用户退出工作区 */
    leaveTenant() {
        return this.request("POST", "/tenant/members/leave");
    }
    // ---------- 邀请 ----------
    /** POST /tenant/invitations/ — 邀请列表 */
    listInvitations(params = {}) {
        return this.request("POST", "/tenant/invitations/", params);
    }
    /** POST /tenant/invitations/create */
    createInvitation(data) {
        return this.request("POST", "/tenant/invitations/create", data);
    }
    /** POST /tenant/invitations/accept */
    acceptInvitation(data) {
        return this.request("POST", "/tenant/invitations/accept", data);
    }
    /** POST /tenant/invitations/revoke */
    revokeInvitation(data) {
        return this.request("POST", "/tenant/invitations/revoke", data);
    }
    // ---------- 审计 / 功能开关 ----------
    /** GET /tenant/audit-logs/ */
    getTenantAuditLogs(params = {}) {
        return this.request("GET", "/tenant/audit-logs/", undefined, params);
    }
    /** GET /tenant/me/features/ */
    getMyTenantFeatures() {
        return this.request("GET", "/tenant/me/features/");
    }
    /** POST /tenant/me/features/ */
    updateMyTenantFeatures(data) {
        return this.request("POST", "/tenant/me/features/", data);
    }
}
export default LakerAdminClient;
