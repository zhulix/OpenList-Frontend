// Using bus event system for elegant navigation
import { notify, bus } from "~/utils"
import {
  setManageCurrentPath,
  findStorageByMountPath,
} from "~/utils/managePathUtils"
import {
  loadManageStorages,
  getManageSelectedStorage,
  setManageSelectedStorage,
  getManageStorages,
} from "~/utils/manageStorageUtils"
import { getDriverName } from "./manageStorageUtils"

/**
 * Navigation utility for target paths from ShareTransfer
 * Handles navigating to specific folder locations in the home page
 */
export const navigateToTargetPath = async (targetPath: string) => {
  try {
    // Parse the target path
    const parsed = parseTargetPath(targetPath)

    if (!parsed.isValid) {
      notify.error("无效的目标路径")
      return
    }

    // Load storages if not already loaded - wait for completion
    const currentStorages = getManageStorages()
    if (currentStorages.length === 0) {
      await loadManageStorages()
    }

    // Find the target storage by drive account (mount path)
    const targetMountPath = `/${parsed.driveAccount}`
    const targetStorage = findStorageByMountPath(targetMountPath)

    if (!targetStorage) {
      notify.error(`未找到存储账号: ${parsed.driveAccount}`)
      return
    }

    // Check if we need to switch storage accounts
    const currentStorage = getManageSelectedStorage()
    const needsStorageSwitch =
      !currentStorage || currentStorage.id !== targetStorage.id

    if (needsStorageSwitch) {
      // Switch to the target storage
      setManageSelectedStorage(targetStorage)
      notify.info(`已切换到存储: ${getDriverName(targetStorage.driver)}`)
    }

    // Set the target path with force refresh flag
    const fullPath = `${targetStorage.mount_path}${parsed.internalPath}`
    setManageCurrentPath(fullPath, true)

    // Navigate to home page using bus event system
    bus.emit("to", "/@manage/home")
  } catch (error) {
    console.error("Navigation error:", error)
    notify.error("导航失败，请检查路径是否正确")
  }
}

/**
 * Parse target path into components
 * Similar to the parseTargetPath function in ShareTransfer but exported for reuse
 */
export const parseTargetPath = (path: string) => {
  if (!path || !path.startsWith("/")) {
    return {
      driveAccount: "",
      internalPath: path || "",
      isValid: false,
    }
  }

  const parts = path.split("/").filter((part) => part.trim() !== "")

  if (parts.length === 0) {
    return {
      driveAccount: "",
      internalPath: "",
      isValid: false,
    }
  }

  const driveAccount = parts[0]
  const internalPath = parts.length > 1 ? "/" + parts.slice(1).join("/") : "/"

  return {
    driveAccount,
    internalPath,
    isValid: true,
  }
}
