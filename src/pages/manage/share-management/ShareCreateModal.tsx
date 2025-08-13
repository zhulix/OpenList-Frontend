import { Component, createSignal, Show, createEffect, For } from "solid-js"
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  HStack,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertDescription,
  Box,
  IconButton,
  Badge,
  Checkbox,
} from "@hope-ui/solid"
import { BsX, BsFileEarmark, BsFolder } from "solid-icons/bs"
import { SelectWrapper } from "~/components"
import {
  shareStorageService,
  checkDuplicate,
} from "~/utils/share-storage-service"
import { FILE_TYPE } from "~/utils/share-storage-adapter"
import { notify } from "~/utils"
import { selectedObjs } from "~/store"
import { useRouter } from "~/hooks"

// 从文件路径中提取存储挂载路径
const extractStoragePath = (filePath: string): string => {
  if (!filePath || filePath === "/") return "/"

  // 移除开头的斜杠并分割路径
  const parts = filePath.replace(/^\/+/, "").split("/")

  // 如果路径为空或只有一级，返回根路径
  if (parts.length === 0 || parts[0] === "") return "/"

  // 返回第一级路径作为存储挂载路径
  return "/" + parts[0]
}

interface ShareCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  currentPath?: string // 当前文件浏览器路径，用于确定存储驱动
  preSelectedFiles?: Array<{
    id: string
    name: string
    path: string
    size: number
    is_dir: boolean
  }>
  quickShareFile?: {
    id: string
    name: string
    path: string
    size: number
    is_dir: boolean
  } | null
}

export const ShareCreateModal: Component<ShareCreateModalProps> = (props) => {
  const { pathname } = useRouter()
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  // 表单字段
  const [passcode, setPasscode] = createSignal("")
  const [urlType, setUrlType] = createSignal(1) // 默认为1（不需要提取码）
  const [expiredType, setExpiredType] = createSignal(1)
  const [reqPath, setReqPath] = createSignal("/") // 存储路径，自动从当前路径提取

  // 选中的文件列表（用于显示和操作）
  const [selectedFiles, setSelectedFiles] = createSignal<
    Array<{
      id: string
      name: string
      is_dir: boolean
      path?: string
    }>
  >([])

  // 重复检查相关状态
  const [showDuplicateWarning, setShowDuplicateWarning] = createSignal(false)
  const [forceCreate, setForceCreate] = createSignal(false)
  const [checkingDuplicate, setCheckingDuplicate] = createSignal(false)

  // 重复文件信息（包含文件名）
  const [duplicateFiles, setDuplicateFiles] = createSignal<
    Array<{
      id: string
      name: string
      is_dir: boolean
    }>
  >([])

  // 从选中文件列表移除文件
  const removeFile = (fileId: string) => {
    const newSelectedFiles = selectedFiles().filter(
      (file) => file.id !== fileId,
    )
    setSelectedFiles(newSelectedFiles)

    // 重新检查重复文件
    checkDuplicateFiles(newSelectedFiles)
  }

  // 从重复文件列表中移除文件
  const removeDuplicateFile = (fileId: string) => {
    // 从选中文件列表中移除
    const newSelectedFiles = selectedFiles().filter(
      (file) => file.id !== fileId,
    )
    setSelectedFiles(newSelectedFiles)

    // 从重复文件列表中移除
    const newDuplicateFiles = duplicateFiles().filter(
      (file) => file.id !== fileId,
    )
    setDuplicateFiles(newDuplicateFiles)

    // 如果没有重复文件了，隐藏警告
    if (newDuplicateFiles.length === 0) {
      setShowDuplicateWarning(false)
    }
  }

  // 当模态框打开时，自动填充当前选中的文件ID或快捷分享的文件，并检查重复
  createEffect(() => {
    if (props.isOpen) {
      // 优先处理快捷分享的文件
      if (props.quickShareFile) {
        // 自动设置存储路径
        setReqPath(extractStoragePath(props.quickShareFile.path))

        const quickFile = {
          id: props.quickShareFile.id,
          name: props.quickShareFile.name,
          is_dir: props.quickShareFile.is_dir || false,
          path: props.quickShareFile.path,
        }
        setSelectedFiles([quickFile])
        // 立即检查重复
        checkDuplicateFiles([quickFile])
      } else {
        // 处理当前选中的文件
        const selected = selectedObjs()
        if (selected.length > 0) {
          // 自动设置存储路径
          if (selected[0].path) {
            setReqPath(extractStoragePath(selected[0].path))
          } else if (props.currentPath) {
            setReqPath(extractStoragePath(props.currentPath))
          }

          // 更新选中文件列表
          const fileList = selected.map((obj) => ({
            id: obj.id,
            name: obj.name,
            is_dir: obj.is_dir,
            path: obj.path,
          }))
          setSelectedFiles(fileList)
          // 立即检查重复
          checkDuplicateFiles(fileList)
        } else if (props.currentPath) {
          // 如果没有选中文件但有当前路径，也设置存储路径
          setReqPath(extractStoragePath(props.currentPath))
        }
      }
    }
  })

  // 重置表单
  const resetForm = () => {
    setPasscode("")
    setUrlType(1) // 默认为1（不需要提取码）
    setExpiredType(1)
    setReqPath("/")
    setSelectedFiles([])
    setError(null)
    setShowDuplicateWarning(false)
    setForceCreate(false)
    setCheckingDuplicate(false)
    setDuplicateFiles([])
  }

  // 处理模态框关闭
  const handleClose = () => {
    if (!loading()) {
      resetForm()
      props.onClose()
    }
  }

  // 检查重复文件（内部方法）
  const checkDuplicateFiles = async (
    fileList: Array<{
      id: string
      name: string
      is_dir: boolean
      path?: string
    }>,
  ) => {
    if (fileList.length === 0) {
      setShowDuplicateWarning(false)
      setDuplicateFiles([])
      return
    }

    setCheckingDuplicate(true)
    setError(null)

    try {
      // 提取文件ID列表
      const fidList = fileList.map((file) => file.id)

      // 调用重复检查API
      const duplicateResult = await checkDuplicate(fidList, reqPath())

      if (duplicateResult?.has_duplicate && duplicateResult.duplicate_fids) {
        // 找出重复的文件信息
        const duplicateFileList = fileList.filter((file) =>
          duplicateResult.duplicate_fids!.includes(file.id),
        )

        setDuplicateFiles(duplicateFileList)
        setShowDuplicateWarning(true)
      } else {
        // 没有重复文件
        setShowDuplicateWarning(false)
        setDuplicateFiles([])
      }
    } catch (err) {
      console.error("Check duplicate error:", err)
      setError(err instanceof Error ? err.message : "检查重复文件失败")
    } finally {
      setCheckingDuplicate(false)
    }
  }

  // 创建分享的主要处理函数
  const handleCreateShare = async () => {
    const currentSelectedFiles = selectedFiles()

    if (currentSelectedFiles.length === 0) {
      setError("请选择要分享的文件")
      return
    }

    // urlType=1 不需要密码；urlType=2 需要密码
    if (urlType() === 2 && passcode().trim().length === 0) {
      setError("URL类型2需要设置提取码")
      return
    }

    // 如果有重复文件且没有勾选强制创建，则提示用户
    if (showDuplicateWarning() && !forceCreate()) {
      setError("检测到重复文件，请移除重复文件或勾选强制创建")
      return
    }

    await createShareDirectly(forceCreate())
  }

  // 直接创建分享（内部方法）
  const createShareDirectly = async (forceCreate: boolean = false) => {
    const currentSelectedFiles = selectedFiles()

    setLoading(true)
    setError(null)

    try {
      // 检测文件类型
      const hasDirectories = currentSelectedFiles.some((file) => file.is_dir)
      const fileType = hasDirectories ? FILE_TYPE.DIRECTORY : FILE_TYPE.FILE

      // 构建文件列表对象，包含 id、name 和 dir
      const currentPath = props.currentPath || pathname()
      const fidListWithNames = currentSelectedFiles.map((file) => ({
        id: file.id,
        dir: currentPath, // 使用当前目录路径
        name: file.name,
      }))

      // 使用新的数据库存储服务创建分享
      const result = await shareStorageService.createShare({
        fid_list: fidListWithNames,
        description: `批量分享 ${currentSelectedFiles.length} 个${hasDirectories ? "项目" : "文件"}`,
        url_type: urlType(),
        passcode: urlType() === 2 ? passcode().trim() : "",
        expired_type: expiredType(),
        file_type: fileType,
        force_create: forceCreate,
      })

      if (result.success) {
        notify.success(
          forceCreate ? "分享创建成功（已忽略重复文件）" : "分享创建成功",
        )
        props.onSuccess()
        handleClose()
      } else {
        setError(result.message || "创建分享失败")
      }
    } catch (err) {
      console.error("Create share error:", err)
      setError(err instanceof Error ? err.message : "创建分享失败")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal opened={props.isOpen} onClose={handleClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>创建分享</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <VStack spacing="$4" alignItems="stretch">
            {/* 错误提示 */}
            <Show when={error()}>
              <Alert status="danger">
                <AlertIcon />
                <AlertDescription>{error()}</AlertDescription>
              </Alert>
            </Show>

            {/* 重复文件警告 */}
            <Show when={showDuplicateWarning() && duplicateFiles().length > 0}>
              <Alert status="warning">
                <VStack alignItems="stretch" spacing="$3" flex="1">
                  <AlertDescription>
                    检测到 {duplicateFiles().length}{" "}
                    个重复文件，这些文件已经在其他分享中存在。您可以移除这些文件或勾选强制创建。
                  </AlertDescription>

                  {/* 重复文件列表 */}
                  <Box
                    border="1px solid $warning6"
                    borderRadius="$md"
                    maxHeight="150px"
                    overflowY="auto"
                    bg="$warning1"
                  >
                    <For each={duplicateFiles()}>
                      {(file) => (
                        <HStack
                          p="$3"
                          spacing="$3"
                          alignItems="center"
                          borderBottom="1px solid $warning4"
                          _last={{ borderBottom: "none" }}
                          _hover={{ backgroundColor: "$warning2" }}
                        >
                          {/* 文件图标 */}
                          <Show
                            when={file.is_dir}
                            fallback={
                              <BsFileEarmark color="$warning9" size={16} />
                            }
                          >
                            <BsFolder color="$warning9" size={16} />
                          </Show>

                          {/* 文件名 */}
                          <Text
                            flex="1"
                            fontSize="$sm"
                            fontWeight="medium"
                            color="$warning11"
                          >
                            {file.name}
                          </Text>

                          {/* 文件类型标签 */}
                          <Badge variant="subtle" colorScheme="warning">
                            {file.is_dir ? "文件夹" : "文件"}
                          </Badge>

                          {/* 移除按钮 */}
                          <IconButton
                            aria-label="移除重复文件"
                            icon={<BsX />}
                            size="sm"
                            variant="ghost"
                            colorScheme="warning"
                            onClick={() => removeDuplicateFile(file.id)}
                            disabled={loading() || checkingDuplicate()}
                          />
                        </HStack>
                      )}
                    </For>
                  </Box>

                  {/* 强制创建选项 */}
                  <Checkbox
                    checked={forceCreate()}
                    onChange={(e) =>
                      setForceCreate((e.target as HTMLInputElement).checked)
                    }
                    disabled={loading() || checkingDuplicate()}
                    colorScheme="warning"
                  >
                    <Text fontSize="$sm" color="$warning11">
                      强制创建分享（忽略重复文件警告）
                    </Text>
                  </Checkbox>
                </VStack>
              </Alert>
            </Show>

            {/* 分享标题 */}
            {/* <FormControl required>
              <FormLabel>分享标题</FormLabel>
              <Input
                placeholder="请输入分享标题"
                value={title()}
                onInput={(e) => setTitle(e.currentTarget.value)}
                disabled={loading()}
              />
            </FormControl> */}

            {/* 重复检查状态 */}
            <Show when={checkingDuplicate()}>
              <Alert status="info">
                <AlertIcon />
                <HStack spacing="$2" alignItems="center">
                  <Spinner size="sm" />
                  <AlertDescription>正在检查文件重复...</AlertDescription>
                </HStack>
              </Alert>
            </Show>

            {/* 要分享的文件列表 */}
            <FormControl required>
              <FormLabel>要分享的文件 ({selectedFiles().length} 个)</FormLabel>
              <Show
                when={selectedFiles().length > 0}
                fallback={
                  <Box
                    p="$4"
                    border="1px dashed $neutral6"
                    borderRadius="$md"
                    textAlign="center"
                    color="$neutral9"
                  >
                    <Text>请先选择要分享的文件</Text>
                  </Box>
                }
              >
                <Box
                  border="1px solid $neutral6"
                  borderRadius="$md"
                  maxHeight="200px"
                  overflowY="auto"
                >
                  <For each={selectedFiles()}>
                    {(file) => (
                      <HStack
                        p="$3"
                        spacing="$3"
                        alignItems="center"
                        borderBottom="1px solid $neutral4"
                        _last={{ borderBottom: "none" }}
                        _hover={{ backgroundColor: "$neutral2" }}
                      >
                        {/* 文件图标 */}
                        <Show
                          when={file.is_dir}
                          fallback={<BsFileEarmark color="$info9" size={16} />}
                        >
                          <BsFolder color="$warning9" size={16} />
                        </Show>

                        {/* 文件名 */}
                        <Text flex="1" fontSize="$sm" fontWeight="medium">
                          {file.name}
                        </Text>

                        {/* 文件类型标签 */}
                        <Badge
                          variant="subtle"
                          colorScheme={file.is_dir ? "warning" : "info"}
                        >
                          {file.is_dir ? "文件夹" : "文件"}
                        </Badge>

                        {/* 移除按钮 */}
                        <IconButton
                          aria-label="移除文件"
                          icon={<BsX />}
                          size="sm"
                          variant="ghost"
                          colorScheme="danger"
                          onClick={() => removeFile(file.id)}
                          disabled={loading()}
                        />
                      </HStack>
                    )}
                  </For>
                </Box>
              </Show>
              <Text fontSize="$sm" color="$neutral9" mt="$2">
                提示：您可以移除不需要分享的文件
              </Text>
            </FormControl>

            {/* 存储路径（只读显示） */}
            {/* <FormControl>
              <FormLabel>存储路径</FormLabel>
              <Input
                value={reqPath()}
                disabled={true}
                placeholder="自动检测存储路径"
              />
              <Text fontSize="$sm" color="neutral.500" mt="$1">
                存储路径已自动从文件位置检测，用于确定使用哪个存储驱动
              </Text>
            </FormControl> */}

            {/* 类型 */}
            <FormControl>
              <FormLabel>提取码</FormLabel>
              <SelectWrapper
                value={urlType()}
                onChange={setUrlType}
                options={[
                  { value: 1, label: "不需要" },
                  { value: 2, label: "需要" },
                ]}
              />
            </FormControl>

            {/* 提取码, urltype 2 才展示 */}
            {urlType() === 2 && (
              <FormControl>
                <FormLabel>提取码（代码）</FormLabel>
                <Input
                  placeholder={
                    urlType() === 2 ? "请输入4位提取码" : "无需提取码"
                  }
                  value={passcode()}
                  onInput={(e) => setPasscode(e.currentTarget.value)}
                  disabled={loading() || urlType() === 1}
                  maxLength={4}
                />
              </FormControl>
            )}

            {/* 过期类型 */}
            <FormControl>
              <FormLabel>过期类型</FormLabel>
              <SelectWrapper
                value={expiredType()}
                onChange={setExpiredType}
                options={[
                  { value: 1, label: "永久有效" },
                  { value: 2, label: "7天后过期" },
                  { value: 3, label: "30天后过期" },
                ]}
              />
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <HStack spacing="$2">
            <Button variant="ghost" onClick={handleClose} disabled={loading()}>
              取消
            </Button>
            <Button
              colorScheme="primary"
              onClick={handleCreateShare}
              disabled={loading() || checkingDuplicate()}
              leftIcon={loading() ? <Spinner size="sm" /> : undefined}
            >
              {loading()
                ? `创建中... (${selectedFiles().length})`
                : `创建分享（${selectedFiles().length}）`}
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

export default ShareCreateModal
