import { ShareItem } from "~/types/share"
import {
  getShareManagementList,
  createShareManagement,
  deleteShareManagement,
  updateShareManagement,
  checkShareManagementValid,
  checkShareDuplicate,
  ShareManagementCreateRequest,
  DuplicateCheckResponse,
} from "./share-management-api"
import { convertToShareItem, convertToDbFormat } from "./share-storage-adapter"
import { getCurrentStoragePath } from "./share-api"

export class ShareStorageService {
  // 获取分享列表
  async getShares(): Promise<ShareItem[]> {
    try {
      const resp = await getShareManagementList()
      if (resp.data) {
        return resp.data.items.map(convertToShareItem)
      }
      return []
    } catch (error) {
      console.error("Failed to get shares from database:", error)
      throw error
    }
  }

  // 检查文件重复
  async checkDuplicate(
    fidList: string[],
    reqPath: string,
  ): Promise<DuplicateCheckResponse | null> {
    try {
      const resp = await checkShareDuplicate(fidList, reqPath)
      return resp.data || null
    } catch (error) {
      console.error("Failed to check duplicate:", error)
      return null
    }
  }

  // 创建分享
  async createShare(shareData: {
    fid_list: Array<{ id: string; name: string; dir: string | null }>
    description?: string
    url_type: number
    passcode: string
    expired_type: number
    resource_id?: string
    file_type?: number
    force_create?: boolean
  }): Promise<{
    success: boolean
    share?: ShareItem
    duplicate_check?: DuplicateCheckResponse
    message: string
  }> {
    try {
      const req: ShareManagementCreateRequest = {
        ...shareData,
        req_path: getCurrentStoragePath(),
      }
      const resp = await createShareManagement(req)
      if (resp.data) {
        return {
          success: resp.data.success,
          share: resp.data.share
            ? convertToShareItem(resp.data.share)
            : undefined,
          duplicate_check: resp.data.duplicate_check,
          message: resp.data.message,
        }
      }
      throw new Error("No data returned from API")
    } catch (error) {
      console.error("Failed to create share in database:", error)
      throw error
    }
  }

  // 删除分享
  async deleteShare(shareId: string): Promise<void> {
    try {
      await deleteShareManagement(parseInt(shareId))
    } catch (error) {
      console.error("Failed to delete share from database:", error)
      throw error
    }
  }

  // 批量删除分享
  async deleteShares(shareIds: string[]): Promise<void> {
    try {
      const numericIds = shareIds.map((id) => parseInt(id))
      // 这里需要调用批量删除API
      for (const id of numericIds) {
        await deleteShareManagement(id)
      }
    } catch (error) {
      console.error("Failed to batch delete shares from database:", error)
      throw error
    }
  }

  // 更新分享
  async updateShare(
    shareId: string,
    updates: Partial<ShareItem>,
  ): Promise<void> {
    try {
      const dbUpdates = convertToDbFormat(updates as ShareItem)
      await updateShareManagement(parseInt(shareId), dbUpdates)
    } catch (error) {
      console.error("Failed to update share in database:", error)
      throw error
    }
  }

  // 检查分享有效性
  async checkShareValid(shareId: string): Promise<boolean> {
    try {
      const resp = await checkShareManagementValid(parseInt(shareId))
      return resp.data?.valid || false
    } catch (error) {
      console.error("Failed to check share validity:", error)
      return false
    }
  }

  // 获取分享统计
  async getStatistics(): Promise<{
    total: number
    active: number
    expired: number
    cancelled: number
    dumped: number
    not_dumped: number
  } | null> {
    try {
      const resp = await getShareManagementList()
      if (resp.data) {
        const items = resp.data.items
        return {
          total: items.length,
          active: items.filter((item) => item.status === "active").length,
          expired: items.filter((item) => item.status === "expired").length,
          cancelled: items.filter((item) => item.status === "cancelled").length,
          dumped: items.filter((item) => item.is_dumped).length,
          not_dumped: items.filter((item) => !item.is_dumped).length,
        }
      }
      return null
    } catch (error) {
      console.error("Failed to get statistics:", error)
      return null
    }
  }
}

// 单例实例
export const shareStorageService = new ShareStorageService()

// 导出便捷方法
export const getShares = () => shareStorageService.getShares()
export const createShare = (
  data: Parameters<typeof shareStorageService.createShare>[0],
) => shareStorageService.createShare(data)
export const deleteShare = (id: string) => shareStorageService.deleteShare(id)
export const updateShare = (id: string, updates: Partial<ShareItem>) =>
  shareStorageService.updateShare(id, updates)
export const checkShareValid = (id: string) =>
  shareStorageService.checkShareValid(id)
export const checkDuplicate = (fidList: string[], reqPath: string) =>
  shareStorageService.checkDuplicate(fidList, reqPath)
export const getShareStatistics = () => shareStorageService.getStatistics()
