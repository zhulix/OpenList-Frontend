import { createSignal } from "solid-js"
import {
  getManageSelectedStorage,
  getManageStorages,
  setManageSelectedStorage,
} from "./manageStorageUtils"
import type { Storage } from "../types/storage"

/**
 * Utility for managing the current directory path in the manage section using localStorage.
 * This provides a centralized way to handle path state that persists across page reloads
 * and is independent of the URL routing system.
 *
 * Updated to include storage context - paths are now scoped to selected storage.
 */

// Storage key for localStorage
const MANAGE_PATH_STORAGE_KEY = "manage_home_current_path"

/**
 * Gets the stored path from localStorage, with fallback to storage root or system root
 */
const getStoredPath = (): string => {
  try {
    const storedPath = localStorage.getItem(MANAGE_PATH_STORAGE_KEY)
    if (storedPath) {
      return storedPath
    }

    // If no stored path, use selected storage mount path as default
    const selectedStorage = getManageSelectedStorage()
    return selectedStorage ? selectedStorage.mount_path : "/"
  } catch {
    // Fallback to selected storage mount path or root
    const selectedStorage = getManageSelectedStorage()
    return selectedStorage ? selectedStorage.mount_path : "/"
  }
}

// Internal signal for reactive path state
const [currentPath, setCurrentPath] = createSignal(getStoredPath())

// Signal to track the last path change with force flag
const [lastPathChange, setLastPathChange] = createSignal<{
  path: string
  force: boolean
  timestamp: number
}>({
  path: getStoredPath(),
  force: false,
  timestamp: Date.now(),
})

/**
 * Sets the current manage path and persists it to localStorage
 * @param path - The new path to set
 * @param force - Whether to force refresh on next load
 */
export const setManageCurrentPath = (path: string, force?: boolean): void => {
  // Validate that path is within selected storage scope
  const selectedStorage = getManageSelectedStorage()
  if (selectedStorage && !path.startsWith(selectedStorage.mount_path)) {
    console.warn(
      `Path ${path} is not within selected storage ${selectedStorage.mount_path}`,
    )
    // Force path to be within storage scope
    path = selectedStorage.mount_path
  }

  setCurrentPath(path)
  setLastPathChange({
    path,
    force: force || false,
    timestamp: Date.now(),
  })

  try {
    localStorage.setItem(MANAGE_PATH_STORAGE_KEY, path)
  } catch {
    // Ignore localStorage errors (e.g., in private browsing mode)
  }
}

/**
 * Gets the current manage path from the reactive signal
 * @returns The current path
 */
export const getManageCurrentPath = (): string => {
  return currentPath()
}

/**
 * Gets the last path change information including force flag
 * @returns Object with path, force flag, and timestamp
 */
export const getLastPathChange = () => {
  return lastPathChange()
}

/**
 * Checks if a storage is currently selected
 * @returns Whether a storage is selected
 */
export const hasManageStorageSelected = (): boolean => {
  return getManageSelectedStorage() !== null
}

/**
 * Resets the current path to the selected storage's mount path
 * This should be called when storage selection changes
 */
export const resetManagePathToStorage = (): void => {
  const selectedStorage = getManageSelectedStorage()
  if (selectedStorage) {
    setManageCurrentPath(selectedStorage.mount_path)
  } else {
    setManageCurrentPath("/")
  }
}

/**
 * Refresh function for manage section that uses the localStorage-based path
 * This should be used instead of usePath().refresh() in manage components
 * @param retryPass - Whether to retry with password (optional)
 * @param force - Whether to force refresh bypassing cache (optional)
 */
export const refreshManageView = (
  retryPass?: boolean,
  force?: boolean,
): void => {
  // Use the global refresh function set by ManageObj.tsx
  if (typeof window !== "undefined" && (window as any).manageRefresh) {
    ;(window as any).manageRefresh(retryPass, force)
  } else {
    console.warn(
      "manageRefresh function not available. Make sure ManageObj is mounted.",
    )
  }
}

/**
 * Hook for components that need to access and update the manage path
 * This provides a consistent interface for path management across all manage components
 *
 * @returns Object with path getter and setter functions
 */
export const useManagePath = () => {
  return {
    /**
     * Get the current manage path
     */
    getCurrentPath: getManageCurrentPath,

    /**
     * Set the current manage path
     */
    setCurrentPath: setManageCurrentPath,

    /**
     * Get the current path value (non-reactive)
     */
    getPath: () => getManageCurrentPath(),

    /**
     * Check if storage is selected
     */
    hasStorageSelected: hasManageStorageSelected,

    /**
     * Reset path to storage root
     */
    resetToStorage: resetManagePathToStorage,

    /**
     * Refresh the manage view using the localStorage-based path
     * @param retryPass - Whether to retry with password (optional)
     * @param force - Whether to force refresh bypassing cache (optional)
     */
    refresh: refreshManageView,
  }
}

/**
 * Extracts the storage-relative path from an absolute path
 * @param absolutePath - The absolute path
 * @returns The path relative to the selected storage
 */
export const extractStoragePath = (absolutePath: string): string => {
  const selectedStorage = getManageSelectedStorage()
  if (!selectedStorage) {
    return absolutePath
  }

  const mountPath = selectedStorage.mount_path
  if (absolutePath.startsWith(mountPath)) {
    const relativePath = absolutePath.substring(mountPath.length)
    return relativePath.startsWith("/") ? relativePath : "/" + relativePath
  }

  return absolutePath
}

/**
 * Gets the ID of the currently selected storage
 */
export const getManageStorageId = (): number | null => {
  const storage = getManageSelectedStorage()
  return storage ? storage.id : null
}

/**
 * Finds a storage account by its mount path
 */
export const findStorageByMountPath = (mountPath: string): Storage | null => {
  const storages = getManageStorages()
  return storages.find((storage) => storage.mount_path === mountPath) || null
}

/**
 * Finds a storage account that contains the given path
 */
export const findStorageForPath = (path: string): Storage | null => {
  const storages = getManageStorages()
  return storages.find((storage) => path.startsWith(storage.mount_path)) || null
}

/**
 * Utility function to join paths safely
 * This is a re-export of the pathJoin utility for convenience
 */
export { pathJoin } from "./path"
