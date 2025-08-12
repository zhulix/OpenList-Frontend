#!/usr/bin/env node

/**
 * 验证分享管理功能的构建和导入
 * 运行此脚本来检查所有修复是否正确
 */

const fs = require("fs")
const path = require("path")

console.log("🔍 验证分享管理功能修复...\n")

// 检查文件是否存在
const filesToCheck = [
  "src/pages/manage/share-management/ShareManagement.tsx",
  "src/pages/manage/share-management/ShareCreateModal.tsx",
  "src/pages/manage/share-management/ShareDetailModal.tsx",
  "src/types/share.ts",
  "src/utils/share-api.ts",
]

console.log("📁 检查文件存在性:")
filesToCheck.forEach((file) => {
  const fullPath = path.join(__dirname, file)
  if (fs.existsSync(fullPath)) {
    console.log(`  ✅ ${file}`)
  } else {
    console.log(`  ❌ ${file} - 文件不存在`)
  }
})

// 检查导入修复
console.log("\n🔧 检查导入修复:")

const checkImports = (filePath, checks) => {
  if (!fs.existsSync(path.join(__dirname, filePath))) {
    console.log(`  ⚠️  ${filePath} - 文件不存在，跳过检查`)
    return
  }

  const content = fs.readFileSync(path.join(__dirname, filePath), "utf8")

  checks.forEach((check) => {
    if (check.shouldExist) {
      if (content.includes(check.pattern)) {
        console.log(`  ✅ ${filePath}: 包含 "${check.pattern}"`)
      } else {
        console.log(`  ❌ ${filePath}: 缺少 "${check.pattern}"`)
      }
    } else {
      if (!content.includes(check.pattern)) {
        console.log(`  ✅ ${filePath}: 已移除 "${check.pattern}"`)
      } else {
        console.log(`  ❌ ${filePath}: 仍包含 "${check.pattern}"`)
      }
    }
  })
}

// 检查 ShareManagement.tsx
checkImports("src/pages/manage/share-management/ShareManagement.tsx", [
  { pattern: "createDisclosure", shouldExist: true },
  { pattern: "useDisclosure", shouldExist: false },
  { pattern: "SelectTrigger", shouldExist: false },
  { pattern: "BsCheck2Circle", shouldExist: false },
])

// 检查 ShareCreateModal.tsx
checkImports("src/pages/manage/share-management/ShareCreateModal.tsx", [
  { pattern: "SelectWrapper", shouldExist: true },
  { pattern: "SelectTrigger", shouldExist: false },
  { pattern: "BsCheck", shouldExist: false },
])

// 检查 ShareDetailModal.tsx
checkImports("src/pages/manage/share-management/ShareDetailModal.tsx", [
  { pattern: "BsLink45deg", shouldExist: true },
  { pattern: "BsCheck2Circle", shouldExist: false },
])

// 检查菜单配置
console.log("\n📋 检查菜单配置:")
checkImports("src/pages/manage/sidemenu_items.tsx", [
  { pattern: "IoShareSocial", shouldExist: true },
  { pattern: "share_management", shouldExist: true },
  { pattern: "share-management/ShareManagement", shouldExist: true },
])

// 检查右键菜单
console.log("\n🖱️  检查右键菜单:")
checkImports("src/pages/manage/home/context-menu.tsx", [
  { pattern: "BsShare", shouldExist: true },
  { pattern: "shareStorage", shouldExist: true },
  { pattern: "addToShareManagement", shouldExist: true },
])

// 检查类型定义
console.log("\n📝 检查类型定义:")
checkImports("src/types/share.ts", [
  { pattern: "ShareItem", shouldExist: true },
  { pattern: "ShareStatus", shouldExist: true },
  { pattern: "ShareCreateRequest", shouldExist: true },
])

// 检查 API 函数
console.log("\n🌐 检查 API 函数:")
checkImports("src/utils/share-api.ts", [
  { pattern: "createShare", shouldExist: true },
  { pattern: "batchCreateShare", shouldExist: true },
  { pattern: "shareStorage", shouldExist: true },
])

// 检查国际化
console.log("\n🌍 检查国际化:")
checkImports("src/lang/zh-CN/manage.json", [
  { pattern: "share_management", shouldExist: true },
])

console.log("\n🎉 验证完成!")
console.log("\n📖 下一步:")
console.log("  1. 运行 npm run build 或 yarn build 验证构建")
console.log("  2. 启动开发服务器测试功能")
console.log("  3. 检查浏览器控制台是否有错误")
console.log("  4. 测试分享管理功能的各个操作")

console.log("\n🔗 相关文档:")
console.log("  - 功能文档: src/pages/manage/share-management/README.md")
console.log("  - 修复总结: HOPE_UI_FIX_SUMMARY.md")
console.log("  - 演示指南: SHARE_MANAGEMENT_DEMO.md")
