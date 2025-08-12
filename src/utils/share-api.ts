import { CancelToken } from "axios"
import {
  ShareCreateRequest,
  ShareCreateResponse,
  SharePasswordRequest,
  SharePasswordResponse,
  ShareDeleteRequest,
  SharePageTokenRequest,
  SharePageTokenResponse,
  SharePageDetailParams,
  SharePageDetailResponse,
  SaveSharePageRequest,
  TaskResponse,
  MySharePageReq,
  MySharePageResp,
  PResp,
} from "~/types"
import { r } from "."
import { getManageCurrentPath } from "./managePathUtils"

// 从文件路径中提取存储挂载路径
export const extractStoragePath = (filePath: string): string => {
  if (!filePath || filePath === "/") return "/"

  // 移除开头的斜杠并分割路径
  const parts = filePath.replace(/^\/+/, "").split("/")

  // 如果路径为空或只有一级，返回根路径
  if (parts.length === 0 || parts[0] === "") return "/"

  // 返回第一级路径作为存储挂载路径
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

// 创建分享
export const createShare = (
  data: ShareCreateRequest,
  cancelToken?: CancelToken,
): Promise<PResp<ShareCreateResponse>> => {
  return r.post("/share/create", data, {
    cancelToken: cancelToken,
  })
}

// 获取分享密码/链接
export const getSharePassword = (
  data: SharePasswordRequest,
  cancelToken?: CancelToken,
): Promise<PResp<SharePasswordResponse>> => {
  return r.post("/share/password", data, {
    cancelToken: cancelToken,
  })
}

// 取消分享
export const deleteShare = (
  data: ShareDeleteRequest,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post("/share/delete", data, {
    cancelToken: cancelToken,
  })
}

// 检查分享链接有效性
export const checkShareLinkValid = (
  pwdId: string,
  passcode: string = "",
  reqPath: string = "/",
  cancelToken?: CancelToken,
): Promise<PResp<boolean>> => {
  return r.post(
    "/share/check-valid",
    {
      pwd_id: pwdId,
      passcode: passcode,
      req_path: reqPath,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 获取分享页 token
export const getSharePageToken = (
  data: SharePageTokenRequest,
  cancelToken?: CancelToken,
): Promise<PResp<SharePageTokenResponse>> => {
  return r.post("/share/page/token", data, {
    cancelToken: cancelToken,
  })
}

// 获取分享页详情
export const getSharePageDetail = (
  params: SharePageDetailParams,
  cancelToken?: CancelToken,
): Promise<PResp<SharePageDetailResponse>> => {
  return r.get("/share/page/detail", {
    params: params,
    cancelToken: cancelToken,
  })
}

// 转存分享文件
export const saveSharePage = (
  data: SaveSharePageRequest,
  cancelToken?: CancelToken,
): Promise<PResp<TaskResponse>> => {
  return r.post("/share/page/save", data, {
    cancelToken: cancelToken,
  })
}

// 轮询任务状态
export const pollTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<TaskResponse>> => {
  return r.get("/task/status", {
    params: { task_id: taskId },
    cancelToken: cancelToken,
  })
}

// 同步账号分享数据
export const getMySharePage = (
  params: MySharePageReq & { req_path: string },
  cancelToken?: CancelToken,
): Promise<PResp<MySharePageResp>> => {
  return r.post("/share/my-share-page", params, {
    cancelToken: cancelToken,
  })
}

// 创建单个文件分享（内部）- 直接返回分享信息
export const createSingleShare = async (
  fileId: string,
  options: {
    title?: string
    passcode?: string
    urlType?: number
    expiredType?: number
    reqPath?: string
  } = {},
  cancelToken?: CancelToken,
): Promise<PResp<SharePasswordResponse>> => {
  const {
    title = "分享文件",
    passcode = "",
    urlType = 2,
    expiredType = 1,
    reqPath = "/",
  } = options
  const createResp = await createShare(
    {
      fid_list: [fileId],
      req_path: reqPath,
      title,
      url_type: urlType,
      passcode,
      expired_type: expiredType,
    },
    cancelToken,
  )
  if (!createResp.data) throw new Error("创建分享失败")

  // 直接从创建响应中构建 SharePasswordResponse
  const sharePasswordResp: SharePasswordResponse = {
    title: createResp.data.title,
    sub_title: "",
    thumbnail: "",
    share_type: 2,
    pwd_id: createResp.data.pwd_id,
    share_url: createResp.data.share_url,
    url_type: createResp.data.url_type,
    expired_type: createResp.data.expired_type,
    file_num: 1,
    expired_at: createResp.data.expired_at,
    path_info: "/",
    partial_violation: false,
  }

  return {
    code: createResp.code,
    message: createResp.message,
    data: sharePasswordResp,
  }
}

// 批量为多个文件分别创建分享
export const createSharesForIds = async (
  fileIds: string[],
  options: {
    title?: string
    passcode?: string
    urlType?: number
    expiredType?: number
    reqPath?: string
  } = {},
  cancelToken?: CancelToken,
): Promise<Awaited<PResp<SharePasswordResponse>>[]> => {
  const results: Awaited<PResp<SharePasswordResponse>>[] = []
  for (const fid of fileIds) {
    const r = await createSingleShare(fid, options, cancelToken)
    results.push(r)
  }
  return results
}
