/**
 * @alaikis/polyglot-admin-sdk
 * polyglot 用户管理（管理端）REST SDK。
 *
 * 覆盖：用户/角色/权限/租户/成员/邀请/审计/功能开关，以及当前用户信息。
 * 鉴权：构造时传 apiKey（走 api-key-token 头）或 jwtToken（走 Authorization: Bearer）。
 */

export class ApiError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: number | undefined,
		message: string,
		public readonly payload?: unknown
	) {
		super(message);
		this.name = "ApiError";
	}
}

// ---------- 类型 ----------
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

interface Envelope<T> {
	code: number;
	data: T;
	error?: unknown;
	msg?: string | null;
	timestamp?: number;
}

// ---------- 客户端 ----------
export class LakerAdminClient {
	private readonly baseUrl: string;
	private readonly apiKey?: string;
	private readonly jwtToken?: string;
	private readonly _fetch: typeof fetch;

	constructor(opts: AdminClientOptions) {
		if (!opts.baseUrl) throw new Error("baseUrl is required");
		this.baseUrl = opts.baseUrl.replace(/\/$/, "");
		this.apiKey = opts.apiKey;
		this.jwtToken = opts.jwtToken;
		this._fetch = opts.fetch ?? (globalThis.fetch as typeof fetch);
	}

	private buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>): string {
		const p = path.startsWith("/") ? path : `/${path}`;
		const url = this.baseUrl + p;
		if (!query) return url;
		const qs = new URLSearchParams();
		for (const [k, v] of Object.entries(query)) {
			if (v !== undefined && v !== null) qs.append(k, String(v));
		}
		const s = qs.toString();
		return s ? `${url}?${s}` : url;
	}

	private headers(json: boolean): Record<string, string> {
		const h: Record<string, string> = {};
		if (json) h["Content-Type"] = "application/json";
		if (this.apiKey) h["api-key-token"] = this.apiKey;
		if (this.jwtToken) h["Authorization"] = `Bearer ${this.jwtToken}`;
		return h;
	}

	private async request<T>(
		method: "GET" | "POST" | "PUT" | "DELETE",
		path: string,
		body?: unknown,
		query?: Record<string, string | number | boolean | undefined>
	): Promise<T> {
		const init: RequestInit = { method, headers: this.headers(body !== undefined) };
		if (body !== undefined) init.body = JSON.stringify(body);
		const resp = await this._fetch(this.buildUrl(path, query), init);
		const text = await resp.text();
		let json: unknown;
		try {
			json = text ? JSON.parse(text) : undefined;
		} catch {
			json = undefined;
		}
		if (!resp.ok) {
			const env = json as Envelope<unknown> | undefined;
			throw new ApiError(resp.status, env?.code, env?.msg || `HTTP ${resp.status}`, json);
		}
		// 统一 envelope：{code,data,...}；code===0 成功
		const env = json as Envelope<T>;
		if (env && typeof env === "object" && "code" in env) {
			if (env.code !== 0) {
				throw new ApiError(resp.status, env.code, (env.msg as string) || "request failed", json);
			}
			return env.data;
		}
		return json as T;
	}

	// ---------- 用户 ----------
	/** GET /user/me — 当前登录用户信息 */
	getCurrentUser(): Promise<User> {
		return this.request<User>("GET", "/user/me");
	}
	/** POST /user/list */
	getUserList(params: { page?: number; pageSize?: number; search?: string } = {}): Promise<Paginated<User>> {
		return this.request<Paginated<User>>("POST", "/user/list", params);
	}
	/** POST /user/create */
	createUser(data: { username: string; email: string; password: string; roleId?: string }): Promise<User> {
		return this.request<User>("POST", "/user/create", data);
	}
	/** POST /user/update */
	updateUser(data: { id: string; username?: string; email?: string; name?: string; password?: string; roleId?: string }): Promise<User> {
		return this.request<User>("POST", "/user/update", data);
	}
	/** POST /user/delete */
	deleteUser(id: string): Promise<null> {
		return this.request<null>("POST", "/user/delete", { id });
	}

	// ---------- 角色 / 权限 ----------
	/** GET /user/roles */
	getRoleList(): Promise<Role[]> {
		return this.request<Role[]>("GET", "/user/roles");
	}
	/** POST /user/role/create */
	createRole(data: { name: string; key: string; description?: string }): Promise<Role> {
		return this.request<Role>("POST", "/user/role/create", data);
	}
	/** POST /user/role/update */
	updateRole(data: { id: string; name?: string; key?: string; description?: string }): Promise<Role> {
		return this.request<Role>("POST", "/user/role/update", data);
	}
	/** POST /user/role/delete */
	deleteRole(id: string): Promise<null> {
		return this.request<null>("POST", "/user/role/delete", { id });
	}
	/** GET /user/permissions */
	getPermissionList(): Promise<Permission[]> {
		return this.request<Permission[]>("GET", "/user/permissions");
	}
	/** GET /user/role/:id/permissions */
	getRolePermissions(roleId: string): Promise<string[]> {
		return this.request<string[]>("GET", `/user/role/${encodeURIComponent(roleId)}/permissions`);
	}
	/** POST /user/role/permissions */
	saveRolePermissions(roleId: string, permissions: string[]): Promise<null> {
		return this.request<null>("POST", "/user/role/permissions", { role_id: roleId, permissions });
	}

	// ---------- 租户 ----------
	/** GET /tenant/list — platform-admin */
	getTenantList(params: { page?: number; pageSize?: number } = {}): Promise<Paginated<Tenant>> {
		return this.request<Paginated<Tenant>>("POST", "/tenant/list", params);
	}
	/** POST /tenant/update — platform-admin */
	updateTenant(data: { id: string; name?: string; [key: string]: unknown }): Promise<Tenant> {
		return this.request<Tenant>("POST", "/tenant/update", data);
	}
	/** POST /tenant/suspend — platform-admin */
	suspendTenant(id: string): Promise<null> {
		return this.request<null>("POST", "/tenant/suspend", { id });
	}
	/** POST /tenant/create — 自助创建（owner 强制为本人） */
	createTenant(data: { name?: string; slug?: string } = {}): Promise<Tenant> {
		return this.request<Tenant>("POST", "/tenant/create", data);
	}
	/** POST /tenant/create-as — platform-admin 代建 */
	createTenantAs(data: { name: string; slug: string; owner_id: string; plan_id?: string }): Promise<Tenant> {
		return this.request<Tenant>("POST", "/tenant/create-as", data);
	}
	/** GET /tenant/my — 当前用户所属租户 */
	getMyTenantList(): Promise<Tenant[]> {
		return this.request<Tenant[]>("GET", "/tenant/my");
	}
	/** POST /tenant/me/update — 更新当前工作区 */
	updateMyTenant(data: { name?: string; [key: string]: unknown }): Promise<Tenant> {
		return this.request<Tenant>("POST", "/tenant/me/update", data);
	}
	/** POST /tenant/me/delete — 删除当前工作区 */
	deleteMyTenant(): Promise<null> {
		return this.request<null>("POST", "/tenant/me/delete");
	}
	/** POST /tenant/me/transfer-owner — 转移所有权 */
	transferMyTenantOwner(data: { user_id: string }): Promise<null> {
		return this.request<null>("POST", "/tenant/me/transfer-owner", data);
	}

	// ---------- 成员 ----------
	/** POST /tenant/members/ — 成员列表（tenant_id 走请求体） */
	getTenantMembers(params: { tenant_id: string }): Promise<TenantUser[]> {
		return this.request<TenantUser[]>("POST", "/tenant/members/", params);
	}
	/** POST /tenant/members/add */
	addTenantMember(data: { tenant_id: string; user_id: string; role_id: string }): Promise<unknown> {
		return this.request<unknown>("POST", "/tenant/members/add", data);
	}
	/** POST /tenant/members/remove */
	removeTenantMember(data: { tenant_id: string; user_id: string }): Promise<null> {
		return this.request<null>("POST", "/tenant/members/remove", data);
	}
	/** POST /tenant/members/change-role */
	changeMemberRole(data: { id: string; role_id: string }): Promise<null> {
		return this.request<null>("POST", "/tenant/members/change-role", data);
	}
	/** POST /tenant/members/leave — 当前用户退出工作区 */
	leaveTenant(): Promise<null> {
		return this.request<null>("POST", "/tenant/members/leave");
	}

	// ---------- 邀请 ----------
	/** POST /tenant/invitations/ — 邀请列表 */
	listInvitations(params: { tenant_id?: string; page?: number; pageSize?: number } = {}): Promise<Paginated<Invitation>> {
		return this.request<Paginated<Invitation>>("POST", "/tenant/invitations/", params);
	}
	/** POST /tenant/invitations/create */
	createInvitation(data: { tenant_id: string; email: string; role_id: string }): Promise<Invitation> {
		return this.request<Invitation>("POST", "/tenant/invitations/create", data);
	}
	/** POST /tenant/invitations/accept */
	acceptInvitation(data: { token: string }): Promise<unknown> {
		return this.request<unknown>("POST", "/tenant/invitations/accept", data);
	}
	/** POST /tenant/invitations/revoke */
	revokeInvitation(data: { id: string }): Promise<null> {
		return this.request<null>("POST", "/tenant/invitations/revoke", data);
	}

	// ---------- 审计 / 功能开关 ----------
	/** GET /tenant/audit-logs/ */
	getTenantAuditLogs(params: { page?: number; pageSize?: number } = {}): Promise<Paginated<AuditLog>> {
		return this.request<Paginated<AuditLog>>("GET", "/tenant/audit-logs/", undefined, params);
	}
	/** GET /tenant/me/features/ */
	getMyTenantFeatures(): Promise<FeatureFlags> {
		return this.request<FeatureFlags>("GET", "/tenant/me/features/");
	}
	/** POST /tenant/me/features/ */
	updateMyTenantFeatures(data: FeatureFlags): Promise<FeatureFlags> {
		return this.request<FeatureFlags>("POST", "/tenant/me/features/", data);
	}
}

export default LakerAdminClient;
