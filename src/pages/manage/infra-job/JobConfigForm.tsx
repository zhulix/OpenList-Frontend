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
import {
  DirectorySelector,
  DirectorySelection,
} from "~/pages/manage/share-transfer/DirectorySelector"
import { ShareDirectorySelector } from "~/pages/manage/share-transfer/ShareDirectorySelector"

interface JobConfigFormProps {
  jobType: string
  config: any
  errors?: any
  onChange: (config: any) => void
}

const JobConfigForm: Component<JobConfigFormProps> = (props) => {
  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  // 根据任务类型渲染不同的配置表单
  const renderConfigForm = () => {
    switch (props.jobType) {
      case "share_monitor":
        return renderMonitorConfigForm()
      default:
        return (
          <Alert status="warning">
            <AlertIcon />
            <AlertDescription>
              暂不支持 {props.jobType} 类型的配置
            </AlertDescription>
          </Alert>
        )
    }
  }

  // 分享监控配置表单
  const renderMonitorConfigForm = () => {
    const config = props.config as MonitorConfig
    const [showAdvancedOptions, setShowAdvancedOptions] = createSignal(true)

    // 添加目录选择状态
    const [shareDirectory, setShareDirectory] =
      createSignal<DirectorySelection | null>(null)
    const [targetDirectory, setTargetDirectory] =
      createSignal<DirectorySelection | null>(null)

    // 检测平台类型
    const detectPlatform = (shareUrl: string): string => {
      if (shareUrl.includes("pan.baidu.com")) return "baidu"
      if (shareUrl.includes("pan.quark.cn") || shareUrl.includes("drive.uc.cn"))
        return "quark"
      if (
        shareUrl.includes("alipan.com") ||
        shareUrl.includes("www.alipan.com")
      )
        return "aliyundrive"
      if (shareUrl.includes("123pan.com")) return "123pan"
      return "unknown"
    }

    const selectedPlatform = createMemo(() =>
      detectPlatform(config.share_url || ""),
    )

    // 当配置改变时更新目录选择状态
    createEffect(() => {
      if (config.share_dir_path && !shareDirectory()) {
        setShareDirectory({
          path: config.share_dir_path,
          id: config.share_dir_path,
          req_path: config.share_dir_path,
          name:
            config.share_dir_path.split("/").filter(Boolean).pop() || "根目录",
        })
      }
      if (config.target_path && !targetDirectory()) {
        setTargetDirectory({
          path: config.target_path,
          id: config.target_path,
          req_path: config.target_req_path || config.target_path,
          name: config.target_path.split("/").filter(Boolean).pop() || "根目录",
        })
      }
    })

    // 更新配置字段
    const updateConfig = (field: keyof MonitorConfig, value: any) => {
      const newConfig = {
        ...config,
        [field]: value,
      }
      props.onChange(newConfig)
    }

    // 处理分享目录选择
    const handleShareDirectoryChange = (
      directory: DirectorySelection | null,
    ) => {
      setShareDirectory(directory)
      updateConfig("share_dir_path", directory?.path || "")
    }

    // 处理目标目录选择
    const handleTargetDirectoryChange = (
      directory: DirectorySelection | null,
    ) => {
      setTargetDirectory(directory)
      updateConfig("target_path", directory?.path || "")
      updateConfig("target_req_path", directory?.req_path || "")
      updateConfig("target_dir_id", directory?.id || "")
    }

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
                <FormControl invalid={!!props.errors?.share_url}>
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
            <FormControl invalid={!!props.errors?.check_interval}>
              <FormLabel>检查间隔（分钟）*</FormLabel>
              <Input
                type="number"
                placeholder="30"
                value={config.check_interval || 30}
                onInput={(e) => {
                  const value = parseInt(e.currentTarget.value) || 0
                  updateConfig("check_interval", value)
                }}
                min={1}
                max={1440}
              />
              <Show when={props.errors?.check_interval}>
                <FormErrorMessage>
                  {props.errors?.check_interval}
                </FormErrorMessage>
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
      <Box p="$4">{renderConfigForm()}</Box>
    </Box>
  )
}

export default JobConfigForm
