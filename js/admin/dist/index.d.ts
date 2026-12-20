/**
 * @alaikis/polyglot-admin-sdk
 * polyglot 用户管理（管理端）REST SDK。
 *
 * 覆盖：用户/角色/权限/租户/成员/邀请/审计/功能开关，以及当前用户信息。
 * 鉴权：构造时传 apiKey（走 api-key-token 头）或 jwtToken（走 Authorization: Bearer）。
 */
export declare class ApiError extends Error {
    readonly status: number;
    readonly code: number | undefined;
    readonly payload?: unknown;
    constructor(status: number, code: number | undefined, message: string, payload?: unknown);
}
export interface Paginated<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
}
export interface User {
    id: string;
    user_name?: string;
    name?: string;
    email?: string;
    avatar?: string;
    status?: string;
    created_at?: string;
    updated_at?: string;
    [key: string]: unknown;
}
export interface Role {
    id: string;
    name: string;
    key?: string;
    description?: string;
    [key: string]: unknown;
}
export interface Permission {
    key: string;
    name?: string;
    description?: string;
    [key: string]: unknown;
}
export interface Tenant {
    id: string;
    name: string;
    slug?: string;
    status?: string;
    plan_id?: string;
    owner_id?: string;
    created_at?: string;
    [key: string]: unknown;
}
export interface TenantUser {
    id: string;
    tenant_id: string;
    user_id: string;
    role_id: string;
    status?: string;
    joined_at?: string;
    user_name?: string;
    email?: string;
    name?: string;
    [key: string]: unknown;
}
export interface Invitation {
    id: string;
    tenant_id?: string;
    email?: string;
    role_id?: string;
    status?: string;
    token?: string;
    created_at?: string;
    expires_at?: string;
    [key: string]: unknown;
}
export interface AuditLog {
    id: string;
    actor_id?: string;
    action?: string;
    resource?: string;
    ip?: string;
    user_agent?: string;
    created_at?: string;
    [key: string]: unknown;
}
export type FeatureFlags = Record<string, boolean>;
export interface AdminClientOptions {
    /** 后端根地址，例如 https://api.hottol.com/laker/api/v1 */
    baseUrl: string;
    /** API Key（走 api-key-token 头） */
    apiKey?: string;
    /** JWT（走 Authorization: Bearer） */
    jwtToken?: string;
    /** 自定义 fetch（可选，默认全局 fetch） */
    fetch?: typeof fetch;
}
export declare class LakerAdminClient {
    private readonly baseUrl;
    private readonly apiKey?;
    private readonly jwtToken?;
    private readonly _fetch;
    constructor(opts: AdminClientOptions);
    private buildUrl;
    private headers;
    private request;
    /** GET /user/me — 当前登录用户信息 */
    getCurrentUser(): Promise<User>;
    /** POST /user/list */
    getUserList(params?: {
        page?: number;
        pageSize?: number;
        search?: string;
    }): Promise<Paginated<User>>;
    /** POST /user/create */
    createUser(data: {
        username: string;
        email: string;
        password: string;
        roleId?: string;
    }): Promise<User>;
    /** POST /user/update */
    updateUser(data: {
        id: string;
        username?: string;
        email?: string;
        name?: string;
        password?: string;
        roleId?: string;
    }): Promise<User>;
    /** POST /user/delete */
    deleteUser(id: string): Promise<null>;
    /** GET /user/roles */
    getRoleList(): Promise<Role[]>;
    /** POST /user/role/create */
    createRole(data: {
        name: string;
        key: string;
        description?: string;
    }): Promise<Role>;
    /** POST /user/role/update */
    updateRole(data: {
        id: string;
        name?: string;
        key?: string;
        description?: string;
    }): Promise<Role>;
    /** POST /user/role/delete */
    deleteRole(id: string): Promise<null>;
    /** GET /user/permissions */
    getPermissionList(): Promise<Permission[]>;
    /** GET /user/role/:id/permissions */
    getRolePermissions(roleId: string): Promise<string[]>;
    /** POST /user/role/permissions */
    saveRolePermissions(roleId: string, permissions: string[]): Promise<null>;
    /** GET /tenant/list — platform-admin */
    getTenantList(params?: {
        page?: number;
        pageSize?: number;
    }): Promise<Paginated<Tenant>>;
    /** POST /tenant/update — platform-admin */
    updateTenant(data: {
        id: string;
        name?: string;
        [key: string]: unknown;
    }): Promise<Tenant>;
    /** POST /tenant/suspend — platform-admin */
    suspendTenant(id: string): Promise<null>;
    /** POST /tenant/create — 自助创建（owner 强制为本人） */
    createTenant(data?: {
        name?: string;
        slug?: string;
    }): Promise<Tenant>;
    /** POST /tenant/create-as — platform-admin 代建 */
    createTenantAs(data: {
        name: string;
        slug: string;
        owner_id: string;
        plan_id?: string;
    }): Promise<Tenant>;
    /** GET /tenant/my — 当前用户所属租户 */
    getMyTenantList(): Promise<Tenant[]>;
    /** POST /tenant/me/update — 更新当前工作区 */
    updateMyTenant(data: {
        name?: string;
        [key: string]: unknown;
    }): Promise<Tenant>;
    /** POST /tenant/me/delete — 删除当前工作区 */
    deleteMyTenant(): Promise<null>;
    /** POST /tenant/me/transfer-owner — 转移所有权 */
    transferMyTenantOwner(data: {
        user_id: string;
    }): Promise<null>;
    /** POST /tenant/members/ — 成员列表（tenant_id 走请求体） */
    getTenantMembers(params: {
        tenant_id: string;
    }): Promise<TenantUser[]>;
    /** POST /tenant/members/add */
    addTenantMember(data: {
        tenant_id: string;
        user_id: string;
        role_id: string;
    }): Promise<unknown>;
    /** POST /tenant/members/remove */
    removeTenantMember(data: {
        tenant_id: string;
        user_id: string;
    }): Promise<null>;
    /** POST /tenant/members/change-role */
    changeMemberRole(data: {
        id: string;
        role_id: string;
    }): Promise<null>;
    /** POST /tenant/members/leave — 当前用户退出工作区 */
    leaveTenant(): Promise<null>;
    /** POST /tenant/invitations/ — 邀请列表 */
    listInvitations(params?: {
        tenant_id?: string;
        page?: number;
        pageSize?: number;
    }): Promise<Paginated<Invitation>>;
    /** POST /tenant/invitations/create */
    createInvitation(data: {
        tenant_id: string;
        email: string;
        role_id: string;
    }): Promise<Invitation>;
    /** POST /tenant/invitations/accept */
    acceptInvitation(data: {
        token: string;
    }): Promise<unknown>;
    /** POST /tenant/invitations/revoke */
    revokeInvitation(data: {
        id: string;
    }): Promise<null>;
    /** GET /tenant/audit-logs/ */
    getTenantAuditLogs(params?: {
        page?: number;
        pageSize?: number;
    }): Promise<Paginated<AuditLog>>;
    /** GET /tenant/me/features/ */
    getMyTenantFeatures(): Promise<FeatureFlags>;
    /** POST /tenant/me/features/ */
    updateMyTenantFeatures(data: FeatureFlags): Promise<FeatureFlags>;
}
export default LakerAdminClient;
