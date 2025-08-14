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
} from "@hope-ui/solid"
import { BsFolder, BsHouse, BsArrowLeft } from "solid-icons/bs"
import { DirectorySelection } from "~/types/share-transfer"
import { Obj } from "~/types"
import { fsList, handleRespWithoutNotify, notify } from "~/utils"
import {
  getManageCurrentPath,
  hasManageStorageSelected,
  extractStoragePath,
} from "~/utils/managePathUtils"
import { getManageSelectedStorage } from "~/utils/manageStorageUtils"
import axios from "axios"

interface DirectorySelectorProps {
  value: DirectorySelection | null
  onChange: (directory: DirectorySelection | null) => void
}

export const DirectorySelector: Component<DirectorySelectorProps> = (props) => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [currentPath, setCurrentPath] = createSignal("/")
  const [directories, setDirectories] = createSignal<Obj[]>([])
  const [loading, setLoading] = createSignal(false)
  const [selectedDir, setSelectedDir] = createSignal<DirectorySelection | null>(
    null,
  )
  const [error, setError] = createSignal<string | null>(null)

  const cardBg = useColorModeValue("white", "$neutral3")

  // 获取目录列表
  const loadDirectories = async (path: string) => {
    if (!hasManageStorageSelected()) {
      setError("请先选择存储")
      return
    }

    setLoading(true)
    setError(null)

    try {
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

  // 进入目录
  const enterDirectory = (dir: Obj) => {
    const newPath =
      currentPath() === "/" ? `/${dir.name}` : `${currentPath()}/${dir.name}`
    setCurrentPath(newPath)
    loadDirectories(newPath)
  }

  // 返回上级目录
  const goBack = () => {
    const pathParts = currentPath().split("/").filter(Boolean)
    if (pathParts.length > 0) {
      pathParts.pop()
      const newPath = pathParts.length > 0 ? `/${pathParts.join("/")}` : "/"
      setCurrentPath(newPath)
      loadDirectories(newPath)
    }
  }

  // 返回根目录
  const goHome = () => {
    setCurrentPath("/")
    loadDirectories("/")
  }

  // 检查当前路径是否为根目录（不可选择）
  const isRootDirectory = () => {
    const selectedStorage = getManageSelectedStorage()
    if (!selectedStorage) return true

    // 如果当前路径等于存储的挂载路径，则为根目录
    return currentPath() === selectedStorage.mount_path || currentPath() === "/"
  }

  // 选择当前目录
  const selectCurrentDirectory = () => {
    // 禁止选择根目录
    if (isRootDirectory()) {
      notify.error("不能选择根目录作为保存位置，请选择子目录")
      return
    }

    const pathParts = currentPath().split("/").filter(Boolean)
    const reqPath = extractStoragePath(currentPath())

    // 查找当前目录对应的ID
    let dirId = currentPath() // 使用路径作为ID
    let dirName = "根目录"

    if (pathParts.length > 0) {
      dirName = pathParts[pathParts.length - 1]
    }

    setSelectedDir({
      path: currentPath(),
      id: dirId,
      req_path: reqPath,
      name: dirName,
    })
  }

  // 确认选择
  const handleConfirm = () => {
    props.onChange(selectedDir())
    onClose()
  }

  // 打开选择器时初始化
  const handleOpen = () => {
    if (!hasManageStorageSelected()) {
      notify.error("请先在文件管理中选择存储")
      return
    }

    // 使用当前管理页面的路径作为初始路径
    const initialPath = getManageCurrentPath() || "/"
    setCurrentPath(initialPath)
    setSelectedDir(null)
    setError(null)
    loadDirectories(initialPath)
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

      <Modal opened={isOpen()} onClose={onClose} size="lg">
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

              {/* 当前目录选择 */}
              <Box
                p="$3"
                borderWidth="1px"
                borderColor={
                  isRootDirectory()
                    ? "$neutral5"
                    : selectedDir()?.path === currentPath()
                      ? "$primary8"
                      : "$neutral6"
                }
                borderRadius="$md"
                cursor={isRootDirectory() ? "not-allowed" : "pointer"}
                onClick={isRootDirectory() ? undefined : selectCurrentDirectory}
                bg={
                  isRootDirectory()
                    ? "$neutral2"
                    : selectedDir()?.path === currentPath()
                      ? "$primary3"
                      : cardBg()
                }
                _hover={
                  isRootDirectory()
                    ? {}
                    : {
                        backgroundColor:
                          selectedDir()?.path === currentPath()
                            ? "$primary4"
                            : "$neutral4",
                      }
                }
                opacity={isRootDirectory() ? 0.6 : 1}
              >
                <HStack spacing="$2">
                  <BsFolder />
                  <Text
                    fontWeight="$medium"
                    color={isRootDirectory() ? "$neutral9" : "inherit"}
                  >
                    {isRootDirectory() ? "根目录（不可选择）" : "选择当前目录"}
                  </Text>
                  <Text fontSize="$sm" color="$neutral11">
                    ({currentPath()})
                  </Text>
                </HStack>
                <Show when={isRootDirectory()}>
                  <Text fontSize="$xs" color="$neutral9" mt="$1">
                    请选择子目录作为保存位置
                  </Text>
                </Show>
              </Box>

              {/* 目录列表 */}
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
                                {new Date(dir.modified).toLocaleDateString()}
                              </Text>
                            </HStack>
                          </Box>
                        )}
                      </For>
                    </VStack>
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
                disabled={!selectedDir()}
                onClick={handleConfirm}
              >
                确认选择
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
