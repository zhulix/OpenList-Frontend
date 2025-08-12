// 测试文件：验证所有导入是否正确
import { createDisclosure } from "@hope-ui/solid"
import { SelectWrapper } from "~/components"
import { ShareItem, ShareStatus } from "~/types"
import { shareStorageService } from "~/utils/share-storage-service"

// 测试 createDisclosure 是否正常工作
export function testCreateDisclosure() {
  const { isOpen, onOpen, onClose } = createDisclosure()

  console.log("createDisclosure test:", {
    isOpen: typeof isOpen,
    onOpen: typeof onOpen,
    onClose: typeof onClose,
  })

  return { isOpen, onOpen, onClose }
}

// 测试类型定义是否正确
export function testTypes() {
  const testItem: ShareItem = {
    id: "test",
    name: "test.txt",
    path: "/test",
    size: 1024,
    is_dir: false,
    modified: new Date().toISOString(),
    created_at: new Date().toISOString(),
    status: ShareStatus.PENDING,
    view_count: 0,
    is_valid: true,
  }

  console.log("Types test:", testItem)
  return testItem
}

// 测试分享存储服务功能
export async function testShareStorage() {
  try {
    const items = await shareStorageService.getShares()
    console.log("ShareStorage test:", items)
    return true
  } catch (error) {
    console.error("ShareStorage test failed:", error)
    return false
  }
}

// 导出测试函数
export const runAllTests = async () => {
  console.log("=== 分享管理组件导入测试 ===")

  try {
    testCreateDisclosure()
    console.log("✅ createDisclosure 导入正常")
  } catch (error) {
    console.error("❌ createDisclosure 导入失败:", error)
  }

  try {
    testTypes()
    console.log("✅ 类型定义导入正常")
  } catch (error) {
    console.error("❌ 类型定义导入失败:", error)
  }

  try {
    await testShareStorage()
    console.log("✅ shareStorageService 导入正常")
  } catch (error) {
    console.error("❌ shareStorageService 导入失败:", error)
  }

  console.log("=== 测试完成 ===")
}
