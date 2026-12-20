# @alaikis/polyglot-admin-sdk

polyglot 用户管理（管理端）REST SDK。覆盖用户/角色/权限/租户/成员/邀请/审计/功能开关，以及当前用户信息。

## 安装

```bash
npm i @alaikis/polyglot-admin-sdk
```

## 使用

```ts
import { LakerAdminClient } from "@alaikis/polyglot-admin-sdk";

const admin = new LakerAdminClient({
  baseUrl: "https://api.hottol.com/laker/api/v1",
  apiKey: process.env.LAKER_API_KEY, // 或 jwtToken: "<jwt>"
});

// 当前用户
const me = await admin.getCurrentUser();

// 我所属的租户
const tenants = await admin.getMyTenantList();

// 成员管理
const members = await admin.getTenantMembers({ tenant_id: tenants[0].id });
await admin.addTenantMember({ tenant_id: tenants[0].id, user_id: "u_1", role_id: "tenant-member" });

// 邀请
await admin.createInvitation({ tenant_id: tenants[0].id, email: "a@b.com", role_id: "tenant-member" });
await admin.listInvitations({ tenant_id: tenants[0].id });
```

## 鉴权
- `apiKey` → 请求头 `api-key-token`
- `jwtToken` → 请求头 `Authorization: Bearer <jwt>`

## RBAC
多数端点需要 `tenant-admin`；`/tenant/list|update|suspend|create-as` 需要 `platform-admin`；`/user/me`、`/tenant/my`、`features GET`、`invitations/accept` 任意已认证用户可访问。

## 方法一览
用户：`getCurrentUser` `getUserList` `createUser` `updateUser` `deleteUser`
角色/权限：`getRoleList` `createRole` `updateRole` `deleteRole` `getPermissionList` `getRolePermissions` `saveRolePermissions`
租户：`getTenantList` `updateTenant` `suspendTenant` `createTenant` `createTenantAs` `getMyTenantList` `updateMyTenant` `deleteMyTenant` `transferMyTenantOwner`
成员：`getTenantMembers` `addTenantMember` `removeTenantMember` `changeMemberRole` `leaveTenant`
邀请：`listInvitations` `createInvitation` `acceptInvitation` `revokeInvitation`
审计/功能：`getTenantAuditLogs` `getMyTenantFeatures` `updateMyTenantFeatures`
