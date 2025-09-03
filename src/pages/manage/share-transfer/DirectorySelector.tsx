import { Component, createSignal, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  createDisclosure,
  IconButton,
  Spinner,
  useColorModeValue,
  Input,
} from "@hope-ui/solid"
import { BsFolder, BsHouse, BsArrowLeft, BsPlus } from "solid-icons/bs"
import { Portal } from "solid-js/web"
import { DirectorySelection } from "~/types/share-transfer"
import { Obj, Storage } from "~/types"
import {
  fsList,
  handleRespWithoutNotify,
  notify,
  fsMkdir,
  handleRespWithNotifySuccess,
} from "~/utils"
import { extractStoragePath } from "~/utils/managePathUtils"
import {
  loadManageStorages,
  getManageStorages,
  getDriverIcon,
  getDriverName,
} from "~/utils/manageStorageUtils"
import axios from "axios"

interface DirectorySelectorProps {
  value: DirectorySelection | null
  onChange: (directory: DirectorySelection | null) => void
  platformRestriction?: string // 平台限制，如 "quark", "baidu" 等
}

export const DirectorySelector: Component<DirectorySelectorProps> = (props) => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [currentPath, setCurrentPath] = createSignal("/")
  const [directories, setDirectories] = createSignal<Obj[]>([])
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [currentStorage, setCurrentStorage] = createSignal<Storage | null>(null)
  const [isInStorageRoot, setIsInStorageRoot] = createSignal(true) // 是否在存储根目录（显示存储列表）
  const [currentDirectoryId, setCurrentDirectoryId] = createSignal<string>("") // 当前目录ID

  // 新建文件夹相关状态
  const [showCreateFolder, setShowCreateFolder] = createSignal(false)
  const [newFolderName, setNewFolderName] = createSignal("")
  const [creatingFolder, setCreatingFolder] = createSignal(false)

  const cardBg = useColorModeValue("white", "$neutral3")

  // 检查存储是否匹配平台限制
  const isStorageMatchPlatform = (storage: Storage): boolean => {
    if (!props.platformRestriction) return true

    const platform = props.platformRestriction.toLowerCase()
    const driver = storage.driver.toLowerCase()

    // 平台映射关系
    if (platform === "quark") {
      return driver.includes("quark")
    }
    if (platform === "baidu") {
      return driver.includes("baidu")
    }
    if (platform === "unknown") {
      return true // 未知平台允许选择任何存储
    }

    return false
  }

  // 获取过滤后的存储列表
  const getFilteredStorages = (): Storage[] => {
    const allStorages = getManageStorages()
    return allStorages.filter(isStorageMatchPlatform)
  }

  // 获取目录列表
  const loadDirectories = async (path: string, storage?: Storage) => {
    setLoading(true)
    setError(null)

    try {
      // 如果路径是根目录且没有指定存储，显示存储列表
      if (path === "/" && !storage) {
        setIsInStorageRoot(true)
        setCurrentStorage(null)

        // 加载存储列表
        await loadManageStorages()
        const filteredStorages = getFilteredStorages()

        if (filteredStorages.length === 0) {
          setError(
            props.platformRestriction
              ? `没有找到匹配 ${getDriverName(props.platformRestriction)} 的存储账号`
              : "没有可用的存储账号",
          )
        }

        setDirectories([])
        setLoading(false)
        return
      }

      // 如果有存储但路径是根目录，进入存储根目录
      if (storage && path === "/") {
        setIsInStorageRoot(false)
        setCurrentStorage(storage)
        setCurrentPath(storage.mount_path)
        path = storage.mount_path
      }

      // 加载指定路径的目录
      const response = await fsList(
        path,
        "", // password
        1, // page
        0, // per_page (0 means all)
        false, // refresh
        new axios.CancelToken(() => {}),
      )

      handleRespWithoutNotify(
        response,
        (data) => {
          // 只显示目录
          const dirs = data.content?.filter((item: Obj) => item.is_dir) || []
          setDirectories(dirs)
        },
        (msg: string) => {
          setError(msg || "加载目录失败")
        },
      )
    } catch (err: any) {
      console.error("加载目录失败:", err)
      setError(err.message || "加载目录失败")
    } finally {
      setLoading(false)
    }
  }

  // 选择存储
  const selectStorage = (storage: Storage) => {
    setCurrentStorage(storage)
    setIsInStorageRoot(false)
    setCurrentDirectoryId("") // 重置目录ID
    loadDirectories("/", storage)
  }

  // 进入目录
  const enterDirectory = (dir: Obj) => {
    const newPath =
      currentPath() === "/" ? `/${dir.name}` : `${currentPath()}/${dir.name}`
    setCurrentPath(newPath)
    // 更新当前目录ID
    if (dir.id) {
      setCurrentDirectoryId(dir.id)
    }
    loadDirectories(newPath)
  }

  // 返回上级目录
  const goBack = () => {
    const storage = currentStorage()

    // 重置当前目录ID（父目录ID需要重新获取）
    setCurrentDirectoryId("")

    // 如果当前在存储根目录，返回存储列表
    if (storage && currentPath() === storage.mount_path) {
      setCurrentPath("/")
      setIsInStorageRoot(true)
      setCurrentStorage(null)
      loadDirectories("/")
      return
    }

    // 否则返回上级目录
    const pathParts = currentPath().split("/").filter(Boolean)
    if (pathParts.length > 0) {
      pathParts.pop()
      const newPath = pathParts.length > 0 ? `/${pathParts.join("/")}` : "/"
      setCurrentPath(newPath)
      loadDirectories(newPath)
    }
  }

  // 返回根目录（存储列表）
  const goHome = () => {
    setCurrentPath("/")
    setIsInStorageRoot(true)
    setCurrentStorage(null)
    loadDirectories("/")
  }

  // 检查当前路径是否为根目录（不可选择）
  const isRootDirectory = () => {
    // 如果在存储根目录（显示存储列表），不可选择
    if (isInStorageRoot()) return true

    const storage = currentStorage()
    if (!storage) return true

    // 如果当前路径等于存储的挂载路径，则为根目录
    return currentPath() === storage.mount_path
  }

  // 创建新文件夹
  const handleCreateFolder = async () => {
    const folderName = newFolderName().trim()
    if (!folderName) {
      notify.error("请输入文件夹名称")
      return
    }

    setCreatingFolder(true)
    try {
      const newPath =
        currentPath() === "/"
          ? `/${folderName}`
          : `${currentPath()}/${folderName}`
      const resp = await fsMkdir(newPath)
      handleRespWithNotifySuccess(resp, () => {
        setNewFolderName("")
        setShowCreateFolder(false)
        loadDirectories(currentPath()) // 刷新目录列表
      })
    } catch (err: any) {
      notify.error(err.message || "创建文件夹失败")
    } finally {
      setCreatingFolder(false)
    }
  }

  // 确认选择当前目录
  const handleConfirm = () => {
    // 禁止选择根目录
    if (isRootDirectory()) {
      notify.error("不能选择根目录作为保存位置，请选择子目录")
      return
    }

    const storage = currentStorage()
    if (!storage) {
      notify.error("请先选择存储账号")
      return
    }

    const pathParts = currentPath().split("/").filter(Boolean)

    // 手动计算 req_path，不依赖全局状态
    const mountPath = storage.mount_path
    let reqPath = currentPath()
    if (currentPath().startsWith(mountPath)) {
      const relativePath = currentPath().substring(mountPath.length)
      reqPath = relativePath.startsWith("/") ? relativePath : "/" + relativePath
    }

    // 使用真正的目录ID
    let dirId = currentDirectoryId() || currentPath() // 优先使用目录ID，否则使用路径
    let dirName = "根目录"

    if (pathParts.length > 0) {
      dirName = pathParts[pathParts.length - 1]
    }

    const selectedDirectory = {
      path: currentPath(),
      id: dirId,
      req_path: reqPath,
      name: dirName,
      storage: storage, // 添加存储信息
    }

    props.onChange(selectedDirectory)
    onClose()
  }

  // 打开选择器时初始化
  const handleOpen = () => {
    // 重置状态
    setCurrentPath("/")
    setIsInStorageRoot(true)
    setCurrentStorage(null)
    setError(null)
    setShowCreateFolder(false)
    setNewFolderName("")

    // 加载存储列表
    loadDirectories("/")
    onOpen()
  }

  // 获取路径面包屑
  const getPathBreadcrumbs = () => {
    const pathParts = currentPath().split("/").filter(Boolean)
    return pathParts
  }

  return (
    <>
      <Box
        p="$4"
        borderWidth="1px"
        borderColor="$neutral7"
        borderRadius="$lg"
        cursor="pointer"
        onClick={handleOpen}
        _hover={{
          borderColor: "$primary8",
          backgroundColor: "$primary1",
        }}
        bg={cardBg()}
        transition="all 0.2s"
        minH="$16"
        display="flex"
        alignItems="center"
      >
        <Show
          when={props.value}
          fallback={
            <HStack spacing="$3" w="$full" justifyContent="center">
              <BsFolder size={20} color="var(--hope-colors-neutral9)" />
              <Text color="$neutral11" fontSize="$md">
                点击选择保存目录
              </Text>
            </HStack>
          }
        >
          <VStack spacing="$2" alignItems="flex-start" w="$full">
            <HStack spacing="$2" alignItems="center">
              <BsFolder size={16} color="var(--hope-colors-primary9)" />
              <Text fontSize="$md" fontWeight="$semibold" color="$neutral12">
                {props.value!.name}
              </Text>
            </HStack>
            <Text fontSize="$sm" color="$neutral10" pl="$6">
              {props.value!.path}
            </Text>
          </VStack>
        </Show>
      </Box>

      <Portal>
        <Modal opened={isOpen()} onClose={onClose} size="xl" zIndex={2000}>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>选择保存目录</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <VStack spacing="$4" alignItems="stretch">
                {/* 错误提示 */}
                <Show when={error()}>
                  <Box p="$3" bg="$danger3" borderRadius="$md">
                    <Text color="$danger11" fontSize="$sm">
                      {error()}
                    </Text>
                  </Box>
                </Show>

                {/* 路径导航 */}
                <HStack spacing="$2" wrap="wrap">
                  <IconButton
                    aria-label="返回根目录"
                    icon={<BsHouse />}
                    size="sm"
                    variant="outline"
                    onClick={goHome}
                  />
                  <Show when={currentPath() !== "/"}>
                    <IconButton
                      aria-label="返回上级"
                      icon={<BsArrowLeft />}
                      size="sm"
                      variant="outline"
                      onClick={goBack}
                    />
                  </Show>
                  <Text fontSize="$sm" color="$neutral11" flex="1">
                    当前路径: {currentPath()}
                  </Text>
                </HStack>

                {/* 路径面包屑 */}
                <Show when={getPathBreadcrumbs().length > 0}>
                  <HStack spacing="$1" wrap="wrap">
                    <Text fontSize="$xs" color="$neutral9">
                      路径:
                    </Text>
                    <Button size="xs" variant="ghost" onClick={goHome}>
                      根目录
                    </Button>
                    <For each={getPathBreadcrumbs()}>
                      {(part, index) => (
                        <>
                          <Text fontSize="$xs" color="$neutral9">
                            /
                          </Text>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              const newPath =
                                "/" +
                                getPathBreadcrumbs()
                                  .slice(0, index() + 1)
                                  .join("/")
                              setCurrentPath(newPath)
                              loadDirectories(newPath)
                            }}
                          >
                            {part}
                          </Button>
                        </>
                      )}
                    </For>
                  </HStack>
                </Show>

                {/* 当前位置信息 */}
                <Box
                  p="$3"
                  borderWidth="1px"
                  borderColor={isRootDirectory() ? "$neutral5" : "$primary8"}
                  borderRadius="$md"
                  bg={isRootDirectory() ? "$neutral2" : "$primary3"}
                  opacity={isRootDirectory() ? 0.6 : 1}
                >
                  <Show when={isInStorageRoot()}>
                    <VStack spacing="$2" alignItems="flex-start">
                      <HStack spacing="$2">
                        <BsFolder />
                        <Text fontWeight="$medium" color="$neutral9">
                          存储账号列表
                        </Text>
                        <Show when={props.platformRestriction}>
                          <Text fontSize="$sm" color="$neutral11">
                            (仅显示 {getDriverName(props.platformRestriction)}{" "}
                            账号)
                          </Text>
                        </Show>
                      </HStack>
                      <Text fontSize="$xs" color="$neutral9">
                        请选择一个存储账号，然后选择保存目录
                      </Text>
                    </VStack>
                  </Show>

                  <Show when={!isInStorageRoot()}>
                    <VStack spacing="$2" alignItems="flex-start">
                      <HStack spacing="$2">
                        <Show when={currentStorage()}>
                          {getDriverIcon(currentStorage()!.driver)}
                          <Text
                            fontWeight="$medium"
                            color={
                              isRootDirectory() ? "$neutral9" : "$primary11"
                            }
                          >
                            {getDriverName(currentStorage()!.driver)}
                          </Text>
                          <Text fontSize="$sm" color="$neutral11">
                            - {currentStorage()!.remark || "默认账号"}
                          </Text>
                        </Show>
                      </HStack>
                      <HStack spacing="$2">
                        <BsFolder />
                        <Text
                          fontWeight="$medium"
                          color={isRootDirectory() ? "$neutral9" : "$primary11"}
                        >
                          {isRootDirectory()
                            ? "存储根目录（不可选择）"
                            : "当前目录"}
                        </Text>
                        <Text fontSize="$sm" color="$neutral11">
                          ({currentPath()})
                        </Text>
                      </HStack>
                      <Show when={isRootDirectory()}>
                        <Text fontSize="$xs" color="$neutral9">
                          请选择子目录作为保存位置
                        </Text>
                      </Show>
                      <Show when={!isRootDirectory()}>
                        <Text fontSize="$xs" color="$primary10">
                          点击"确认选择"将选择此目录作为保存位置
                        </Text>
                      </Show>
                    </VStack>
                  </Show>
                </Box>

                {/* 新建文件夹 */}
                <Show when={!isInStorageRoot() && !showCreateFolder()}>
                  <Button
                    leftIcon={<BsPlus />}
                    variant="outline"
                    colorScheme="primary"
                    size="sm"
                    onClick={() => setShowCreateFolder(true)}
                    w="$full"
                  >
                    新建文件夹
                  </Button>
                </Show>

                <Show when={showCreateFolder()}>
                  <VStack spacing="$2" alignItems="stretch">
                    <Input
                      placeholder="输入文件夹名称"
                      value={newFolderName()}
                      onInput={(e) => setNewFolderName(e.currentTarget.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleCreateFolder()
                        } else if (e.key === "Escape") {
                          setShowCreateFolder(false)
                          setNewFolderName("")
                        }
                      }}
                    />
                    <HStack spacing="$2">
                      <Button
                        colorScheme="primary"
                        size="sm"
                        loading={creatingFolder()}
                        disabled={!newFolderName().trim()}
                        onClick={handleCreateFolder}
                        flex="1"
                      >
                        创建
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setShowCreateFolder(false)
                          setNewFolderName("")
                        }}
                        flex="1"
                      >
                        取消
                      </Button>
                    </HStack>
                  </VStack>
                </Show>

                {/* 存储/目录列表 */}
                <Box
                  maxH="300px"
                  overflowY="auto"
                  borderWidth="1px"
                  borderColor="$neutral6"
                  borderRadius="$md"
                  p="$2"
                >
                  <Show
                    when={!loading()}
                    fallback={
                      <Box textAlign="center" py="$4">
                        <Spinner />
                        <Text mt="$2" fontSize="$sm">
                          加载中...
                        </Text>
                      </Box>
                    }
                  >
                    {/* 显示存储列表 */}
                    <Show when={isInStorageRoot()}>
                      <Show
                        when={getFilteredStorages().length > 0}
                        fallback={
                          <Box textAlign="center" py="$4">
                            <Text color="$neutral11" fontSize="$sm">
                              {props.platformRestriction
                                ? `没有找到匹配 ${getDriverName(props.platformRestriction)} 的存储账号`
                                : "没有可用的存储账号"}
                            </Text>
                          </Box>
                        }
                      >
                        <VStack spacing="$1" alignItems="stretch">
                          <For each={getFilteredStorages()}>
                            {(storage) => (
                              <Box
                                p="$3"
                                borderRadius="$md"
                                cursor="pointer"
                                onClick={() => selectStorage(storage)}
                                _hover={{ backgroundColor: "$neutral4" }}
                                bg={cardBg()}
                              >
                                <HStack spacing="$3">
                                  {getDriverIcon(storage.driver)}
                                  <VStack
                                    spacing="$1"
                                    alignItems="flex-start"
                                    flex="1"
                                  >
                                    <Text fontWeight="$medium">
                                      {getDriverName(storage.driver)}
                                    </Text>
                                    <Text fontSize="$sm" color="$neutral11">
                                      {storage.remark || storage.mount_path}
                                    </Text>
                                  </VStack>
                                </HStack>
                              </Box>
                            )}
                          </For>
                        </VStack>
                      </Show>
                    </Show>

                    {/* 显示目录列表 */}
                    <Show when={!isInStorageRoot()}>
                      <Show
                        when={directories().length > 0}
                        fallback={
                          <Box textAlign="center" py="$4">
                            <Text color="$neutral11" fontSize="$sm">
                              此目录下没有子目录
                            </Text>
                          </Box>
                        }
                      >
                        <VStack spacing="$1" alignItems="stretch">
                          <For each={directories()}>
                            {(dir) => (
                              <Box
                                p="$2"
                                borderRadius="$md"
                                cursor="pointer"
                                onClick={() => enterDirectory(dir)}
                                _hover={{ backgroundColor: "$neutral4" }}
                                bg={cardBg()}
                              >
                                <HStack spacing="$2">
                                  <BsFolder />
                                  <Text flex="1">{dir.name}</Text>
                                  <Text fontSize="$xs" color="$neutral9">
                                    {new Date(
                                      dir.modified,
                                    ).toLocaleDateString()}
                                  </Text>
                                </HStack>
                              </Box>
                            )}
                          </For>
                        </VStack>
                      </Show>
                    </Show>
                  </Show>
                </Box>
              </VStack>
            </ModalBody>
            <ModalFooter>
              <HStack spacing="$2">
                <Button variant="outline" onClick={onClose}>
                  取消
                </Button>
                <Button
                  colorScheme="primary"
                  disabled={isRootDirectory()}
                  onClick={handleConfirm}
                >
                  选择当前目录
                </Button>
              </HStack>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Portal>
    </>
  )
}
