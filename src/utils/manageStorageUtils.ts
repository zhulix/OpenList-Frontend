import { createSignal } from "solid-js"
import { Storage, PageResp } from "~/types"
import { r, handleResp } from "~/utils"
import { notify } from "~/utils"
import { Quark, BaiduNetdisk, Thunder } from "~/components/icons"

/**
 * Utility for managing storage selection in the manage section.
 * This provides centralized storage state management with localStorage persistence.
 */

// Storage key for localStorage
const MANAGE_STORAGE_STORAGE_KEY = "manage_selected_storage"

/**
 * Gets the stored storage from localStorage
 */
const getStoredStorage = (): Storage | null => {
  try {
    const stored = localStorage.getItem(MANAGE_STORAGE_STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

// Internal signals for reactive storage state
const [selectedStorage, setSelectedStorage] = createSignal<Storage | null>(
  getStoredStorage(),
)
const [storages, setStorages] = createSignal<Storage[]>([])
const [loadingStorages, setLoadingStorages] = createSignal(false)

/**
 * Sets the selected storage and persists it to localStorage
 * @param storage - The storage to select, or null to clear selection
 */
export const setManageSelectedStorage = (storage: Storage | null): void => {
  setSelectedStorage(storage)
  try {
    if (storage) {
      localStorage.setItem(MANAGE_STORAGE_STORAGE_KEY, JSON.stringify(storage))
    } else {
      localStorage.removeItem(MANAGE_STORAGE_STORAGE_KEY)
    }
  } catch {
    // Ignore localStorage errors (e.g., in private browsing mode)
  }
}

/**
 * Gets the currently selected storage
 * @returns The selected storage or null
 */
export const getManageSelectedStorage = (): Storage | null => {
  return selectedStorage()
}

/**
 * Gets all available storages
 * @returns Array of available storages
 */
export const getManageStorages = (): Storage[] => {
  return storages()
}

/**
 * Gets the loading state for storages
 * @returns Whether storages are currently being loaded
 */
export const getManageStoragesLoading = (): boolean => {
  return loadingStorages()
}

/**
 * Loads the list of available storages from the API
 */
export const loadManageStorages = async (): Promise<void> => {
  try {
    setLoadingStorages(true)
    const resp: PageResp<Storage> = await r.get("/admin/storage/list")
    handleResp(resp, (data) => {
      // Filter out disabled storages
      const enabledStorages = data.content.filter(
        (storage) => !storage.disabled,
      )
      setStorages(enabledStorages)
    })
  } catch (error) {
    console.error("Failed to load storages:", error)
    notify.error("获取存储列表失败")
  } finally {
    setLoadingStorages(false)
  }
}

/**
 * Gets the driver icon component for a given driver type
 * @param driver - The driver type string
 * @returns JSX element for the driver icon or null
 */
export const getDriverIcon = (driver?: string) => {
  if (!driver) return null

  switch (driver) {
    case "Quark":
    case "quark":
    case "QuarkOpen":
    case "QuarkTV":
    case "UC":
    case "UCTV":
    case "quark_uc":
      return Quark({ size: 16 })
    case "BaiduNetdisk":
    case "baidu_netdisk":
    case "baidu":
      return BaiduNetdisk({ size: 16 })
    case "Thunder":
    case "ThunderBrowser":
    case "ThunderBrowserExpert":
    case "ThunderExpert":
    case "ThunderX":
    case "ThunderXExpert":
      return Thunder({ size: 16 })
    default:
      console.log("没有找到对应的驱动", driver)
      return null
  }
}

/**
 * Gets the human-readable driver name for a given driver type
 * @param driver - The driver type string
 * @returns Human-readable driver name
 */
export const getDriverName = (driver?: string): string => {
  if (!driver) return "未知"

  switch (driver) {
    case "Quark":
    case "quark":
    case "QuarkOpen":
    case "QuarkTV":
    case "quark_uc":
      return "夸克网盘"
    case "UC":
      return "UC"
    case "BaiduNetdisk":
    case "baidu_netdisk":
    case "baidu":
      return "百度网盘"
    case "Thunder":
    case "ThunderBrowser":
    case "ThunderBrowserExpert":
    case "ThunderExpert":
    case "ThunderX":
    case "ThunderXExpert":
      return "迅雷网盘"
    default:
      console.log("没有找到对应的驱动", driver)
      return "未知"
  }
}

/**
 * Hook for components that need to access and manage storage selection
 * @returns Object with storage management functions and state
 */
export const useManageStorage = () => {
  return {
    /**
     * Get the currently selected storage (reactive)
     */
    getSelectedStorage: getManageSelectedStorage,

    /**
     * Set the selected storage
     */
    setSelectedStorage: setManageSelectedStorage,

    /**
     * Get all available storages (reactive)
     */
    getStorages: getManageStorages,

    /**
     * Get loading state (reactive)
     */
    getLoading: getManageStoragesLoading,

    /**
     * Load storages from API
     */
    loadStorages: loadManageStorages,

    /**
     * Get driver icon for a storage
     */
    getDriverIcon,

    /**
     * Get driver name for a storage
     */
    getDriverName,
  }
}
