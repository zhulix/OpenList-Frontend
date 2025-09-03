import { Component, createSignal, For, Show, createEffect } from "solid-js"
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
import { BsFolder, BsHouse, BsArrowLeft, BsFileEarmark } from "solid-icons/bs"
import { Portal } from "solid-js/web"
import { DirectorySelection } from "~/types/share-transfer"
import { Obj } from "~/types"
import { notify, handleRespWithoutNotify, fsShareList } from "~/utils"

interface ShareDirectorySelectorProps {
  shareUrl: string
  password?: string
  value: DirectorySelection | null
  onChange: (directory: DirectorySelection | null) => void
  disabled?: boolean
}

export const ShareDirectorySelector: Component<ShareDirectorySelectorProps> = (
  props,
) => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [currentPath, setCurrentPath] = createSignal("/")
  const [directories, setDirectories] = createSignal<Obj[]>([])
  const [files, setFiles] = createSignal<Obj[]>([])
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [driverType, setDriverType] = createSignal<string>("")
  const [currentId, setCurrentId] = createSignal("0")

  const cardBg = useColorModeValue("white", "$neutral3")

  // 检测驱动类型
  const detectDriverType = (url: string): string => {
    if (url.includes("pan.baidu.com")) return "baidu_netdisk"
    if (url.includes("pan.quark.cn") || url.includes("drive.uc.cn"))
      return "quark_uc"
    if (url.includes("alipan.com") || url.includes("www.alipan.com"))
      return "aliyundrive"
    if (url.includes("123pan.com")) return "123pan"
    return ""
  }

  // 获取分享目录列表
  const loadShareDirectories = async (path: string) => {
    if (!props.shareUrl) {
      setError("请先输入分享链接")
      return
    }

    setLoading(true)
    setError(null)

    try {
      // 根目录使用 ID "0"，其他目录使用对应的 ID
      const idToUse = path === "/" ? "0" : currentId()
      console.log("当前路径:", path, "使用的 ID:", idToUse)
      const response = await fsShareList(
        idToUse,
        props.shareUrl,
        props.password || "",
        path,
        1,
        0,
      )

      handleRespWithoutNotify(
        response,
        (data) => {
          console.log("服务器返回的数据:", data)
          // 分别设置目录和文件
          const dirs = data.content?.filter((item: Obj) => item.is_dir) || []
          const fileList =
            data.content?.filter((item: Obj) => !item.is_dir) || []
          setDirectories(dirs)
          setFiles(fileList)
          setDriverType(data.provider || "")
        },
        (msg: string) => {
          setError(msg || "加载分享目录失败")
        },
      )
    } catch (err: any) {
      console.error("加载分享目录失败:", err)
      setError(err.response?.data?.message || err.message || "加载分享目录失败")
    } finally {
      setLoading(false)
    }
  }

  // 进入目录
  const enterDirectory = (dir: Obj) => {
    const newPath =
      currentPath() === "/" ? `/${dir.name}` : `${currentPath()}/${dir.name}`
    setCurrentPath(newPath)
    // 更新当前目录的 ID，用于查询这个目录的子目录
    if (dir.id) {
      console.log("进入目录，更新 ID 从", currentId(), "到", dir.id)
      setCurrentId(dir.id)
    } else {
      // 如果目录对象没有 ID，使用路径作为备用ID
      console.log("目录对象没有 ID，使用路径作为备用:", newPath)
      setCurrentId(newPath)
    }
    loadShareDirectories(newPath)
  }

  // 返回上级目录
  const goBack = () => {
    const pathParts = currentPath().split("/").filter(Boolean)
    if (pathParts.length > 0) {
      pathParts.pop()
      const newPath = pathParts.length > 0 ? `/${pathParts.join("/")}` : "/"
      setCurrentPath(newPath)
      // 返回上级目录时，重置ID为根目录或使用路径作为备用
      if (newPath === "/") {
        setCurrentId("0")
      } else {
        setCurrentId(newPath) // 使用路径作为备用ID
      }
      loadShareDirectories(newPath)
    }
  }

  // 返回根目录
  const goHome = () => {
    setCurrentPath("/")
    setCurrentId("0")
    loadShareDirectories("/")
  }

  // 确认选择当前目录
  const handleConfirm = () => {
    const pathParts = currentPath().split("/").filter(Boolean)
    const dirName =
      pathParts.length > 0 ? pathParts[pathParts.length - 1] : "根目录"

    const selectedDirectory = {
      path: currentPath(),
      id: currentId(),
      req_path: currentPath(),
      name: dirName,
    }

    props.onChange(selectedDirectory)
    onClose()
  }

  // 打开选择器时初始化
  const handleOpen = () => {
    if (!props.shareUrl) {
      notify.error("请先输入分享链接")
      return
    }

    // 重置状态
    setCurrentPath("/")
    setError(null)
    setCurrentId("0")

    // 加载分享目录列表
    loadShareDirectories("/")
    onOpen()
  }

  // 获取路径面包屑
  const getPathBreadcrumbs = () => {
    const pathParts = currentPath().split("/").filter(Boolean)
    return pathParts
  }

  // 获取驱动名称
  const getDriverName = (driver: string): string => {
    const driverNames: Record<string, string> = {
      baidu_netdisk: "百度网盘",
      quark_uc: "夸克网盘",
      aliyundrive: "阿里云盘",
      "123pan": "123网盘",
    }
    return driverNames[driver] || driver
  }

  return (
    <>
      <Box
        p="$4"
        borderWidth="1px"
        borderColor="$neutral7"
        borderRadius="$lg"
        cursor={props.disabled ? "not-allowed" : "pointer"}
        onClick={props.disabled ? undefined : handleOpen}
        _hover={
          props.disabled
            ? {}
            : {
                borderColor: "$primary8",
                backgroundColor: "$primary1",
              }
        }
        bg={cardBg()}
        transition="all 0.2s"
        minH="$16"
        display="flex"
        alignItems="center"
        opacity={props.disabled ? 0.6 : 1}
      >
        <Show
          when={props.value}
          fallback={
            <HStack spacing="$3" w="$full" justifyContent="center">
              <BsFolder size={20} color="var(--hope-colors-neutral9)" />
              <Text color="$neutral11" fontSize="$md">
                {props.shareUrl ? "点击选择分享目录" : "请先输入分享链接"}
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
            <ModalHeader>选择分享目录</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <VStack spacing="$4" alignItems="stretch">
                {/* 分享信息 */}
                <Box
                  p="$3"
                  borderWidth="1px"
                  borderColor="$neutral6"
                  borderRadius="$md"
                  bg="$neutral2"
                >
                  <VStack spacing="$1" alignItems="flex-start">
                    <Text fontWeight="$medium" color="$neutral12">
                      分享链接
                    </Text>
                    <Text
                      fontSize="$sm"
                      color="$neutral11"
                      style={{ "word-break": "break-all" }}
                    >
                      {props.shareUrl}
                    </Text>
                    <Show when={driverType()}>
                      <Text fontSize="$xs" color="$neutral10">
                        来源: {getDriverName(driverType())}
                      </Text>
                    </Show>
                  </VStack>
                </Box>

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
                              // 导航到指定路径时，使用路径作为备用ID
                              setCurrentId(newPath === "/" ? "0" : newPath)
                              loadShareDirectories(newPath)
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
                  borderColor="$primary8"
                  borderRadius="$md"
                  bg="$primary3"
                >
                  <VStack spacing="$2" alignItems="flex-start">
                    <HStack spacing="$2">
                      <BsFolder />
                      <Text fontWeight="$medium" color="$primary11">
                        {currentPath() === "/" ? "根目录" : "当前目录"}
                      </Text>
                      <Text fontSize="$sm" color="$neutral11">
                        ({currentPath()})
                      </Text>
                    </HStack>
                    <Text fontSize="$xs" color="$primary10">
                      点击"确认选择"将选择此目录
                    </Text>
                  </VStack>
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
                      when={directories().length > 0 || files().length > 0}
                      fallback={
                        <Box textAlign="center" py="$4">
                          <Text color="$neutral11" fontSize="$sm">
                            此目录下没有内容
                          </Text>
                        </Box>
                      }
                    >
                      <VStack spacing="$1" alignItems="stretch">
                        {/* 显示文件夹 */}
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
                                <BsFolder color="var(--hope-colors-primary9)" />
                                <Text flex="1" fontWeight="$medium">
                                  {dir.name}
                                </Text>
                                <Text fontSize="$xs" color="$neutral9">
                                  {new Date(dir.modified).toLocaleDateString()}
                                </Text>
                              </HStack>
                            </Box>
                          )}
                        </For>
                        {/* 显示文件（不可选择） */}
                        <For each={files()}>
                          {(file) => (
                            <Box
                              p="$2"
                              borderRadius="$md"
                              cursor="not-allowed"
                              opacity={0.6}
                              bg={cardBg()}
                            >
                              <HStack spacing="$2">
                                <BsFileEarmark color="var(--hope-colors-neutral8)" />
                                <Text flex="1" color="$neutral10">
                                  {file.name}
                                </Text>
                                <Text fontSize="$xs" color="$neutral8">
                                  {file.size
                                    ? `${Math.round(file.size / 1024)} KB`
                                    : ""}
                                </Text>
                                <Text fontSize="$xs" color="$neutral8">
                                  {new Date(file.modified).toLocaleDateString()}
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
                <Button colorScheme="primary" onClick={handleConfirm}>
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
