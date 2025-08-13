import { CancelToken } from "axios"
import { r } from "./request"
import { PResp } from "~/types"
import {
  BatchTransferRequest,
  BatchTransferResponse,
  ShareTransferTask,
  ShareTransferTaskListResponse,
  ParsedShareLink,
} from "~/types/share-transfer"

// 批量转存分享
export const batchShareTransfer = (
  data: BatchTransferRequest,
  cancelToken?: CancelToken,
): Promise<PResp<BatchTransferResponse>> => {
  return r.post("/share-transfer/batch", data, {
    cancelToken: cancelToken,
  })
}

// 获取转存任务列表
export const getShareTransferTasks = (
  params: {
    status?: string
    batch_id?: string
    page?: number
    page_size?: number
  } = {},
  cancelToken?: CancelToken,
): Promise<PResp<ShareTransferTaskListResponse>> => {
  return r.get("/share-transfer/tasks", {
    params: params,
    cancelToken: cancelToken,
  })
}

// 获取单个转存任务详情
export const getShareTransferTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<ShareTransferTask>> => {
  return r.get(`/share-transfer/tasks/${taskId}`, {
    cancelToken: cancelToken,
  })
}

// 执行所有等待的转存任务
export const executePendingTransferTasks = (
  cancelToken?: CancelToken,
): Promise<PResp<string>> => {
  return r.post(
    "/share-transfer/execute-pending",
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// 删除转存任务
export const deleteShareTransferTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<string>> => {
  return r.delete(`/share-transfer/tasks/${taskId}`, {
    cancelToken: cancelToken,
  })
}

// 解析分享链接文本
export const parseShareLinks = (text: string): ParsedShareLink[] => {
  const links: ParsedShareLink[] = []

  // 正则表达式匹配分享链接
  const patterns = [
    // 夸克网盘
    /https?:\/\/pan\.quark\.cn\/s\/[a-zA-Z0-9]+(?:\?[^"\s]*)?/g,
    // UC网盘
    /https?:\/\/drive\.uc\.cn\/s\/[a-zA-Z0-9]+(?:\?[^"\s]*)?/g,
    // 百度网盘
    /https?:\/\/pan\.baidu\.com\/s\/[a-zA-Z0-9]+(?:\?[^"\s]*)?/g,
    // PikPak
    /https?:\/\/mypikpak\.com\/s\/[a-zA-Z0-9]+(?:\?[^"\s]*)?/g,
  ]

  patterns.forEach((pattern) => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach((url) => {
        // 避免重复
        if (!links.find((link) => link.url === url)) {
          links.push({
            url,
            driver_type: getDriverTypeFromUrl(url),
          })
        }
      })
    }
  })

  // 尝试提取标题
  return links.map((link) => ({
    ...link,
    title: extractTitleFromText(text, link.url),
  }))
}

// 从URL判断驱动类型
const getDriverTypeFromUrl = (url: string): ParsedShareLink["driver_type"] => {
  if (url.includes("pan.quark.cn") || url.includes("drive.uc.cn")) {
    return "quark"
  }
  if (url.includes("pan.baidu.com")) {
    return "baidu"
  }
  if (url.includes("mypikpak.com")) {
    return "pikpak"
  }
  return "unknown"
}

// 从文本中提取标题
const extractTitleFromText = (
  text: string,
  url: string,
): string | undefined => {
  const lines = text.split("\n")
  const urlIndex = lines.findIndex((line) => line.includes(url))

  if (urlIndex > 0) {
    // 查找URL前面的行作为标题
    const titleLine = lines[urlIndex - 1].trim()
    if (titleLine && !titleLine.startsWith("http")) {
      // 清理标题，移除特殊字符
      return titleLine.replace(/[「」【】《》]/g, "").trim()
    }
  }

  return undefined
}
