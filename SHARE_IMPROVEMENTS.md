# 分享功能改进

## 修改内容

### 1. 修复创建分享时没有实时读取选中数据的问题

**问题描述：**

- 用户点击"创建分享"按钮时，模态框没有自动填充当前选中的文件ID
- 用户需要手动输入文件ID，体验不佳

**解决方案：**

- 在 `ShareCreateModal.tsx` 中添加了 `createEffect` 来监听模态框打开状态
- 当模态框打开时，自动获取当前选中的文件（通过 `selectedObjs()`）
- 自动填充文件ID到文本框中
- 根据选中文件数量自动设置分享标题

**修改文件：**

- `src/pages/manage/share-management/ShareCreateModal.tsx`

**关键代码：**

```typescript
// 当模态框打开时，自动填充当前选中的文件ID或快捷分享的文件
createEffect(() => {
  if (props.isOpen) {
    // 优先处理快捷分享的文件
    if (props.quickShareFile) {
      setFileIds(props.quickShareFile.id)
      setTitle(`分享 ${props.quickShareFile.name}`)
    } else {
      // 处理当前选中的文件
      const selected = selectedObjs()
      if (selected.length > 0) {
        const ids = selected.map((obj) => obj.id).join("\n")
        setFileIds(ids)
        // 如果只选中一个文件，自动设置标题为文件名
        if (selected.length === 1) {
          setTitle(`分享 ${selected[0].name}`)
        } else {
          setTitle(`批量分享 ${selected.length} 个文件`)
        }
      }
    }
  }
})
```

### 2. 在操作列添加快捷分享按钮

**问题描述：**

- 用户需要先选中文件，然后点击创建分享，操作步骤较多
- 缺少直接对单个文件进行快捷分享的功能

**解决方案：**

- 在分享管理页面的操作列中添加了快捷分享按钮
- 点击快捷分享按钮可以直接打开创建分享模态框并预填充该文件信息
- 使用蓝色主题色的分享图标，提升用户体验

**修改文件：**

- `src/pages/manage/share-management/ShareManagement.tsx`
- `src/pages/manage/share-management/ShareCreateModal.tsx`

**关键功能：**

1. **添加快捷分享状态管理：**

```typescript
// 快捷分享的文件
const [quickShareFile, setQuickShareFile] = createSignal<ShareItem | null>(null)
```

2. **快捷分享处理函数：**

```typescript
// 快捷分享单个文件
const quickShare = (item: ShareItem) => {
  // 设置要快捷分享的文件
  setQuickShareFile(item)
  // 打开创建分享模态框
  onCreateModalOpen()
}
```

3. **操作列中的快捷分享按钮：**

```typescript
<Tooltip label="快捷分享">
  <IconButton
    aria-label="快捷分享"
    icon={<BsShare />}
    size="sm"
    variant="ghost"
    colorScheme="primary"
    onClick={() => quickShare(item)}
  />
</Tooltip>
```

4. **模态框关闭时清理状态：**

```typescript
// 自定义关闭处理，清除快捷分享文件
const handleCreateModalClose = () => {
  setQuickShareFile(null)
  onCreateModalClose()
}
```

5. **传递快捷分享文件到模态框：**

```typescript
<ShareCreateModal
  isOpen={isCreateModalOpen()}
  onClose={handleCreateModalClose}
  onSuccess={loadShareItems}
  quickShareFile={quickShareFile()}
/>
```

## 用户体验改进

### 改进前：

1. 用户需要先选中文件
2. 点击"创建分享"按钮
3. 手动输入文件ID
4. 填写其他分享信息

### 改进后：

1. **批量分享：** 选中多个文件 → 点击"创建分享" → 自动填充所有文件ID和标题
2. **快捷分享：** 直接点击文件行的快捷分享按钮 → 自动填充该文件信息

## 技术细节

- 使用 SolidJS 的 `createEffect` 响应式更新
- 通过 `selectedObjs()` 获取当前选中的文件
- 支持单文件和多文件的自动标题生成
- 保持了原有的手动输入功能作为备选方案
- 添加了适当的状态清理逻辑

## 测试建议

1. 测试选中单个文件后点击"创建分享"
2. 测试选中多个文件后点击"创建分享"
3. 测试点击操作列的快捷分享按钮
4. 测试模态框关闭后状态是否正确清理
5. 测试手动修改自动填充的内容是否正常工作
