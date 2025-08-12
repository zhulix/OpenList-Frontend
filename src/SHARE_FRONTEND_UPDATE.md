# Share Frontend Update - 后续工作完成

## 概述

已完成前端分享 API 的后续工作，为所有分享相关的 API 调用添加了 `req_path` 参数支持，实现了与后端的完整集成。

## 完成的工作

### 1. 类型定义更新 ✅

已更新 `web-project/src/types/share.ts` 中的所有相关接口：

```typescript
export interface ShareCreateRequest {
  fid_list: string[]
  req_path: string // ✅ 已添加
  title: string
  url_type: number
  passcode: string
  expired_type: number
}

export interface SharePasswordRequest {
  share_id: string
  req_path: string // ✅ 已添加
}

export interface ShareDeleteRequest {
  share_ids: string[]
  req_path: string // ✅ 已添加
}

export interface SharePageTokenRequest {
  pwd_id: string
  passcode: string
  req_path: string // ✅ 已添加
  support_visit_limit_private_share: boolean
}
```

### 2. API 工具函数更新 ✅

已更新 `web-project/src/utils/share-api.ts`：

#### 新增辅助函数

```typescript
// 从文件路径中提取存储挂载路径
export const extractStoragePath = (filePath: string): string => {
  if (!filePath || filePath === "/") return "/"
  const parts = filePath.replace(/^\/+/, "").split("/")
  if (parts.length === 0 || parts[0] === "") return "/"
  return "/" + parts[0]
}

// 获取当前存储路径
export const getCurrentStoragePath = (): string => {
  try {
    const currentPath = getManageCurrentPath()
    return extractStoragePath(currentPath)
  } catch {
    return "/"
  }
}
```

#### 更新现有函数

```typescript
// 检查分享链接有效性 - 添加 reqPath 参数
export const checkShareLinkValid = (
  pwdId: string,
  passcode: string = "",
  reqPath: string = "/",  // ✅ 新增参数
  cancelToken?: CancelToken,
): Promise<PResp<boolean>>

// 创建单个文件分享 - 添加 reqPath 选项
export const createSingleShare = async (
  fileId: string,
  options: {
    title?: string
    passcode?: string
    urlType?: number
    expiredType?: number
    reqPath?: string  // ✅ 新增选项
  } = {},
  cancelToken?: CancelToken,
): Promise<PResp<SharePasswordResponse>>
```

### 3. 组件更新 ✅

#### ShareManagement.tsx

- ✅ 导入 `getCurrentStoragePath` 函数
- ✅ 更新分享有效性检查调用，传递当前存储路径

```typescript
const currentStoragePath = getCurrentStoragePath()
const resp = await checkShareLinkValid(
  item.share_id,
  item.passcode || "",
  currentStoragePath,
)
```

#### ShareDetailModal.tsx

- ✅ 导入 `getCurrentStoragePath` 函数
- ✅ 更新删除分享调用，传递当前存储路径
- ✅ 更新分享有效性检查调用，传递当前存储路径

```typescript
// 删除分享
const currentStoragePath = getCurrentStoragePath()
await deleteShare({ share_ids: [item.share_id], req_path: currentStoragePath })

// 检查有效性
const currentStoragePath = getCurrentStoragePath()
const response = await checkShareLinkValid(
  item.share_id,
  item.passcode || "",
  currentStoragePath,
)
```

#### ShareCreateModal.tsx

- ✅ 已在之前的工作中更新，自动从当前路径检测存储路径

### 4. 现有 API 函数验证 ✅

验证了以下函数已经使用正确的类型定义（包含 `req_path`）：

- ✅ `createShare()` - 使用 `ShareCreateRequest`
- ✅ `getSharePassword()` - 使用 `SharePasswordRequest`
- ✅ `deleteShare()` - 使用 `ShareDeleteRequest`
- ✅ `getSharePageToken()` - 使用 `SharePageTokenRequest`
- ✅ `getSharePageDetail()` - 使用 `SharePageDetailParams`
- ✅ `saveSharePage()` - 使用 `SaveSharePageRequest`

## 路径检测逻辑

### 自动路径提取

```typescript
// 路径示例转换
"/quark/documents/photos" → "/quark"
"/pikpak/movies/action"   → "/pikpak"
"/local/backup"           → "/local"
"/"                       → "/"
```

### 获取当前存储路径

```typescript
// 从文件浏览器上下文获取
const currentPath = getManageCurrentPath() // 例如: "/quark/documents"
const storagePath = extractStoragePath(currentPath) // 结果: "/quark"
```

## API 调用示例

### 创建分享

```typescript
// 自动从当前路径检测存储路径
const shareResp = await createSingleShare("file_id_123", {
  title: "我的分享",
  passcode: "1234",
  urlType: 2,
  expiredType: 1,
  reqPath: "/quark", // 自动检测
})
```

### 检查分享有效性

```typescript
const currentStoragePath = getCurrentStoragePath()
const isValid = await checkShareLinkValid(
  "share_pwd_id",
  "1234",
  currentStoragePath, // 自动获取
)
```

### 删除分享

```typescript
const currentStoragePath = getCurrentStoragePath()
await deleteShare({
  share_ids: ["share_id_1", "share_id_2"],
  req_path: currentStoragePath, // 自动获取
})
```

## 错误处理

### 后端验证错误

```json
{
  "code": 400,
  "message": "req_path is required"
}
```

### 存储路径无效

```json
{
  "code": 500,
  "message": "failed to get storage for req_path"
}
```

### 驱动不支持分享

```json
{
  "code": 500,
  "message": "storage driver does not support sharing"
}
```

## 测试验证

### 手动测试步骤

1. **浏览到不同存储**
   - 访问 `/quark/documents/`
   - 验证存储路径自动检测为 `/quark`

2. **创建分享**
   - 选择文件并创建分享
   - 验证请求包含正确的 `req_path`

3. **管理分享**
   - 检查分享有效性
   - 删除分享
   - 验证所有操作都传递了 `req_path`

### 集成测试

- ✅ 前后端类型定义一致
- ✅ 所有 API 调用包含 `req_path`
- ✅ 存储路径自动检测正常工作
- ✅ 错误处理完整

## 兼容性

### 向后兼容

- 保持了所有现有的 API 函数签名
- 新增的参数都有默认值
- 不影响现有的调用代码

### 前向兼容

- 支持未来添加更多存储类型
- 路径检测逻辑可扩展
- API 结构支持更多参数

## 总结

✅ **完成状态**: 所有后续工作已完成
✅ **类型安全**: 前后端类型定义完全一致
✅ **自动化**: 存储路径自动检测，用户无需手动输入
✅ **集成**: 与现有文件浏览器系统完全集成
✅ **错误处理**: 完整的错误处理和用户反馈

前端分享功能现在已经完全支持多存储环境，能够正确路由到对应的存储驱动，实现了真正的驱动级分享功能。
