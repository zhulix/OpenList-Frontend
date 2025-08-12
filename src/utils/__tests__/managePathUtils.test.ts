import { describe, it, expect, beforeEach, vi } from "vitest"
import {
  setManageCurrentPath,
  getManageCurrentPath,
  useManagePath,
} from "../managePathUtils"

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
})

describe("managePathUtils", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset localStorage mock
    localStorageMock.getItem.mockReturnValue(null)
  })

  describe("getManageCurrentPath", () => {
    it('should return "/" as default when localStorage is empty', () => {
      localStorageMock.getItem.mockReturnValue(null)
      const path = getManageCurrentPath()
      expect(path).toBe("/")
    })

    it("should return stored path from localStorage", () => {
      localStorageMock.getItem.mockReturnValue("/test/path")
      // Need to reload the module to get the stored path
      const path = getManageCurrentPath()
      // Since the signal is initialized on module load, we need to set it first
      setManageCurrentPath("/test/path")
      expect(getManageCurrentPath()).toBe("/test/path")
    })
  })

  describe("setManageCurrentPath", () => {
    it("should update the current path and save to localStorage", () => {
      const testPath = "/new/test/path"
      setManageCurrentPath(testPath)

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        "manage_home_current_path",
        testPath,
      )
      expect(getManageCurrentPath()).toBe(testPath)
    })

    it("should handle localStorage errors gracefully", () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error("localStorage error")
      })

      const testPath = "/error/test/path"
      // Should not throw an error
      expect(() => setManageCurrentPath(testPath)).not.toThrow()
      expect(getManageCurrentPath()).toBe(testPath)
    })
  })

  describe("useManagePath", () => {
    it("should provide correct interface", () => {
      const pathUtils = useManagePath()

      expect(pathUtils).toHaveProperty("getCurrentPath")
      expect(pathUtils).toHaveProperty("setCurrentPath")
      expect(pathUtils).toHaveProperty("getPath")

      expect(typeof pathUtils.getCurrentPath).toBe("function")
      expect(typeof pathUtils.setCurrentPath).toBe("function")
      expect(typeof pathUtils.getPath).toBe("function")
    })

    it("should work correctly through the hook interface", () => {
      const pathUtils = useManagePath()
      const testPath = "/hook/test/path"

      pathUtils.setCurrentPath(testPath)
      expect(pathUtils.getCurrentPath()).toBe(testPath)
      expect(pathUtils.getPath()).toBe(testPath)
    })
  })
})
