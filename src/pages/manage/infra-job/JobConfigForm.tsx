import {
  Component,
  createSignal,
  Show,
  createMemo,
  untrack,
  batch,
  createEffect,
} from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Text,
  Input,
  FormControl,
  FormLabel,
  FormErrorMessage,
  FormHelperText,
  Grid,
  GridItem,
  Divider,
  Switch,
  Alert,
  AlertIcon,
  AlertDescription,
  useColorModeValue,
} from "@hope-ui/solid"
import { MonitorConfig } from "~/types/infra-job"
import { DirectorySelector } from "~/pages/manage/share-transfer/DirectorySelector"
import type { DirectorySelection } from "~/types/share-transfer"
import { ShareDirectorySelector } from "~/pages/manage/share-transfer/ShareDirectorySelector"

interface JobConfigFormProps {
  jobType: string
  config: any
  errors?: any
  onChange: (config: any) => void
  // 可选：字段级更新（如提供，将优先使用此方法，避免替换整个 config 对象导致的重渲染与失焦）
  setField?: (field: keyof MonitorConfig, value: any) => void
}

const JobConfigForm: Component<JobConfigFormProps> = (props) => {
  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  // 本地 UI 状态（避免在渲染函数内创建，从而导致重建与失焦）
  const [showAdvancedOptions, setShowAdvancedOptions] = createSignal(true)

  // 目录选择状态（保持稳定，防止每次 props 变化导致内部状态被重置）
  const [shareDirectory, setShareDirectory] =
    createSignal<DirectorySelection | null>(null)
  const [targetDirectory, setTargetDirectory] =
    createSignal<DirectorySelection | null>(null)

  // 平台检测
  const detectPlatform = (shareUrl: string): string => {
    if (shareUrl.includes("pan.baidu.com")) return "baidu"
    if (shareUrl.includes("pan.quark.cn") || shareUrl.includes("drive.uc.cn"))
      return "quark"
    if (shareUrl.includes("alipan.com") || shareUrl.includes("www.alipan.com"))
      return "aliyundrive"
    if (shareUrl.includes("123pan.com")) return "123pan"
    return "unknown"
  }

  const selectedPlatform = createMemo(() =>
    detectPlatform((props.config?.share_url as string) || ""),
  )

  // 初始化目录选择状态（同步外部配置到本地状态）
  createEffect(() => {
    const cfg = props.config as MonitorConfig

    // 分享目录：如果外部配置有值且与当前本地状态不一致，则更新本地状态
    if (cfg?.share_dir_path) {
      const currentShareDir = shareDirectory()
      if (
        !currentShareDir ||
        currentShareDir.path !== cfg.share_dir_path ||
        currentShareDir.id !== (cfg.share_dir_id || cfg.share_dir_path)
      ) {
        setShareDirectory({
          path: cfg.share_dir_path,
          id: cfg.share_dir_id || cfg.share_dir_path,
          req_path: cfg.share_dir_path,
          name: cfg.share_dir_path.split("/").filter(Boolean).pop() || "根目录",
        })
      }
    } else if (shareDirectory()) {
      // 如果外部配置为空，但本地状态有值，清空本地状态
      setShareDirectory(null)
    }

    // 目标目录：如果外部配置有值且与当前本地状态不一致，则更新本地状态
    if (cfg?.target_path && cfg.target_dir_id) {
      const currentTargetDir = targetDirectory()
      if (
        !currentTargetDir ||
        currentTargetDir.path !== cfg.target_path ||
        currentTargetDir.id !== cfg.target_dir_id
      ) {
        setTargetDirectory({
          path: cfg.target_path,
          id: cfg.target_dir_id || cfg.target_path,
          req_path: cfg.target_req_path || cfg.target_path,
          name: cfg.target_path.split("/").filter(Boolean).pop() || "根目录",
        })
      }
    } else if (targetDirectory()) {
      // 如果外部配置为空，但本地状态有值，清空本地状态
      setTargetDirectory(null)
    }
  })

  // 更新配置字段（避免捕获旧的 config，始终基于最新 props.config）
  const updateConfig = (field: keyof MonitorConfig, value: any) => {
    if (props.setField) {
      props.setField(field, value)
      return
    }
    const current = (props.config || {}) as MonitorConfig
    const newConfig = { ...current, [field]: value }
    props.onChange(newConfig)
  }

  // 处理分享目录选择
  const handleShareDirectoryChange = (directory: DirectorySelection | null) => {
    setShareDirectory(directory)
    updateConfig("share_dir_path", directory?.path || "")
    updateConfig("share_dir_id", directory?.id || "")
  }

  // 处理目标目录选择
  const handleTargetDirectoryChange = (
    directory: DirectorySelection | null,
  ) => {
    setTargetDirectory(directory)
    // 使用 path，如果为空则使用 id 作为备用值
    const targetPath = directory?.path || directory?.id || ""
    updateConfig("target_path", targetPath)
    updateConfig("target_req_path", directory?.req_path || "")
    updateConfig("target_dir_id", directory?.id || "")
  }

  // 分享监控配置表单
  const renderMonitorConfigForm = () => {
    const config = (props.config || {}) as MonitorConfig
    return (
      <VStack spacing="$6" alignItems="stretch">
        {/* 分享链接配置 */}
        <VStack spacing="$4" alignItems="stretch">
          <Text fontSize="$md" fontWeight="$medium">
            分享链接配置
          </Text>

          <Box
            p="$4"
            border={`1px solid ${borderColor()}`}
            borderRadius="$md"
            bg={bgColor()}
          >
            <Grid templateColumns="repeat(2, 1fr)" gap="$4">
              <GridItem colSpan={2}>
                <FormControl>
                  <FormLabel>分享源目录</FormLabel>
                  <ShareDirectorySelector
                    shareUrl={config.share_url || ""}
                    password={config.password || ""}
                    value={shareDirectory()}
                    onChange={handleShareDirectoryChange}
                  />
                  <FormHelperText>选择要监控的分享目录（可选）</FormHelperText>
                </FormControl>
              </GridItem>
              <GridItem colSpan={2}>
                <FormControl>
                  <FormLabel>分享链接 *</FormLabel>
                  <Input
                    placeholder="https://pan.quark.cn/s/abc123"
                    value={config.share_url || ""}
                    onInput={(e) =>
                      updateConfig("share_url", e.currentTarget.value)
                    }
                  />
                  <Show when={props.errors?.share_url}>
                    <FormErrorMessage>
                      {props.errors?.share_url}
                    </FormErrorMessage>
                  </Show>
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl>
                  <FormLabel>提取码</FormLabel>
                  <Input
                    placeholder="1234"
                    value={config.password || ""}
                    onInput={(e) =>
                      updateConfig("password", e.currentTarget.value)
                    }
                  />
                </FormControl>
              </GridItem>
            </Grid>
          </Box>
        </VStack>

        <Divider />

        {/* 转存配置 */}
        <Grid templateColumns="repeat(2, 1fr)" gap="$4">
          <GridItem>
            <FormControl>
              <FormLabel>目标存储路径 *</FormLabel>
              <DirectorySelector
                value={targetDirectory()}
                onChange={handleTargetDirectoryChange}
                platformRestriction={selectedPlatform()}
              />
              <Show when={props.errors?.target_path}>
                <FormErrorMessage>{props.errors?.target_path}</FormErrorMessage>
              </Show>
            </FormControl>
          </GridItem>

          <GridItem>
            <FormControl>
              <FormLabel>目标目录ID</FormLabel>
              <Input
                placeholder="dir_123"
                value={targetDirectory()?.id || config.target_dir_id || ""}
                readOnly
                bg="$neutral2"
              />
              <FormHelperText>自动从选择的目录获取</FormHelperText>
            </FormControl>
          </GridItem>
        </Grid>

        {/* 高级选项 */}
        <VStack spacing="$4" alignItems="stretch">
          <HStack justifyContent="space-between" alignItems="center">
            <Text fontSize="$md" fontWeight="$medium">
              高级选项
            </Text>
            <HStack spacing="$3" alignItems="center">
              <Text
                fontSize="$sm"
                color={showAdvancedOptions() ? "success.500" : "neutral.500"}
              >
                {showAdvancedOptions() ? "已展开" : "已收起"}
              </Text>
              <Switch
                checked={showAdvancedOptions()}
                onChange={(e) =>
                  setShowAdvancedOptions(e.currentTarget.checked)
                }
                colorScheme="success"
              />
            </HStack>
          </HStack>

          <Show when={showAdvancedOptions()}>
            <VStack spacing="$4" alignItems="stretch">
              <HStack spacing="$6">
                <FormControl>
                  <HStack spacing="$3" alignItems="center">
                    <Switch
                      checked={config.auto_transfer || false}
                      onChange={(e) =>
                        updateConfig("auto_transfer", e.currentTarget.checked)
                      }
                    />
                    <FormLabel mb="0">自动转存</FormLabel>
                  </HStack>
                </FormControl>

                <FormControl>
                  <HStack spacing="$3" alignItems="center">
                    <Switch
                      checked={config.only_new_files || false}
                      onChange={(e) =>
                        updateConfig("only_new_files", e.currentTarget.checked)
                      }
                    />
                    <FormLabel mb="0">只监控新文件</FormLabel>
                  </HStack>
                </FormControl>
              </HStack>

              <Grid templateColumns="repeat(3, 1fr)" gap="$4">
                <GridItem>
                  <FormControl>
                    <FormLabel>文件扩展名过滤</FormLabel>
                    <Input
                      placeholder=".mp4,.mkv,.avi"
                      value={(config.file_extensions || []).join(",")}
                      onInput={(e) => {
                        const extensions = e.currentTarget.value
                          .split(",")
                          .map((ext) => ext.trim())
                          .filter((ext) => ext)
                        updateConfig("file_extensions", extensions)
                      }}
                    />
                    <FormHelperText>用逗号分隔多个扩展名</FormHelperText>
                  </FormControl>
                </GridItem>

                <GridItem>
                  <FormControl>
                    <FormLabel>最小文件大小（字节）</FormLabel>
                    <Input
                      type="number"
                      placeholder="0"
                      value={config.min_file_size || 0}
                      onInput={(e) => {
                        const value = parseInt(e.currentTarget.value) || 0
                        updateConfig("min_file_size", value)
                      }}
                      min={0}
                    />
                  </FormControl>
                </GridItem>

                <GridItem>
                  <FormControl>
                    <FormLabel>最大文件大小（字节）</FormLabel>
                    <Input
                      type="number"
                      placeholder="0"
                      value={config.max_file_size || 0}
                      onInput={(e) => {
                        const value = parseInt(e.currentTarget.value) || 0
                        updateConfig("max_file_size", value)
                      }}
                      min={0}
                    />
                    <FormHelperText>0表示不限制</FormHelperText>
                  </FormControl>
                </GridItem>
              </Grid>
            </VStack>
          </Show>
        </VStack>
      </VStack>
    )
  }

  return (
    <Box
      bg={bgColor()}
      borderRadius="$md"
      border={`1px solid ${borderColor()}`}
      overflow="hidden"
    >
      <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
        <Text fontSize="$lg" fontWeight="$semibold">
          {props.jobType === "share_monitor" ? "监控配置" : "任务配置"}
        </Text>
      </Box>
      <Box p="$4">
        <Show
          when={props.jobType === "share_monitor"}
          fallback={
            <Alert status="warning">
              <AlertIcon />
              <AlertDescription>
                暂不支持 {props.jobType} 类型的配置
              </AlertDescription>
            </Alert>
          }
        >
          {renderMonitorConfigForm()}
        </Show>
      </Box>
    </Box>
  )
}

export default JobConfigForm
