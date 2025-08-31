import { Component, createSignal, createEffect, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Input,
  Textarea,
  Select,
  SelectTrigger,
  SelectPlaceholder,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  FormControl,
  FormLabel,
  FormErrorMessage,
  FormHelperText,
  Grid,
  GridItem,
  useColorModeValue,
  Spinner,
} from "@hope-ui/solid"
import { BsCheck, BsX } from "solid-icons/bs"
import { useNavigate, useParams } from "@solidjs/router"
import { JobFormData, JobFormErrors, MonitorConfig } from "~/types/infra-job"
import { notify } from "~/utils"
import {
  createJob,
  updateJob,
  getJob,
  getSupportedJobTypes,
  validateCronExpression,
  generateJobKey,
  parseCronExpression,
} from "~/utils/infra-job-api"
import JobConfigForm from "./JobConfigForm"

interface JobFormProps {
  mode: "create" | "edit"
  onSuccess?: () => void // 可选的成功回调函数
  jobId?: string // 可选的任务ID，用于编辑模式
}

const JobForm: Component<JobFormProps> = (props) => {
  const navigate = useNavigate()
  const params = useParams()

  // 获取任务ID，优先使用props中的jobId，否则使用路由参数
  const getJobId = () => props.jobId || params.id

  // 获取默认配置
  const getDefaultConfig = (jobType: string): any => {
    switch (jobType) {
      case "share_monitor":
        return {
          share_url: "",
          password: "",
          target_path: "",
          target_req_path: "",
          target_dir_id: "",
          check_interval: 30,
          auto_transfer: true,
          only_new_files: true,
          file_extensions: [],
          min_file_size: 0,
          max_file_size: 0,
        } as MonitorConfig
      default:
        return {}
    }
  }

  // 表单数据
  const [formData, setFormData] = createSignal<JobFormData>({
    job_name: "",
    job_key: "",
    job_type: "share_monitor",
    description: "",
    schedule_type: "cron",
    cron_expression: "0 */30 * * * *",
    interval_seconds: 1800,
    config: getDefaultConfig("share_monitor"),
  })

  // 表单错误
  const [errors, setErrors] = createSignal<JobFormErrors>({})
  const [loading, setLoading] = createSignal(false)
  const [submitting, setSubmitting] = createSignal(false)
  const [supportedJobTypes, setSupportedJobTypes] = createSignal<string[]>([])

  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  // 加载支持的任务类型
  const loadSupportedJobTypes = async () => {
    try {
      const response = await getSupportedJobTypes()
      if (response.code === 200 && response.data) {
        setSupportedJobTypes(response.data.job_types)
      }
    } catch (err) {
      console.error("Failed to load supported job types:", err)
    }
  }

  // 加载任务数据（编辑模式）
  const loadJobData = async () => {
    const jobId = getJobId()
    if (props.mode !== "edit" || !jobId) return

    try {
      setLoading(true)
      const response = await getJob(Number(jobId))
      if (response.code === 200 && response.data) {
        const job = response.data
        const config = job.config || getDefaultConfig(job.job_type)

        // 如果是 share_monitor 类型，将 share_url 和 password 放入 config
        if (job.job_type === "share_monitor") {
          config.share_url = job.share_url || ""
          config.password = job.password || ""
        }

        setFormData({
          job_name: job.job_name,
          job_key: job.job_key,
          job_type: job.job_type,
          description: job.description,
          schedule_type: job.cron_expression ? "cron" : "interval",
          cron_expression: job.cron_expression || "0 */30 * * * *",
          interval_seconds: job.interval_seconds || 1800,
          config: config,
        })
      } else {
        throw new Error(response.message || "获取任务数据失败")
      }
    } catch (err) {
      console.error("Failed to load job data:", err)
      notify.error("获取任务数据失败")
      navigate("/@manage/infra-job")
    } finally {
      setLoading(false)
    }
  }

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: JobFormErrors = {}
    const data = formData()

    if (!data.job_name.trim()) {
      newErrors.job_name = "任务名称不能为空"
    }

    if (!data.job_key.trim()) {
      newErrors.job_key = "任务Key不能为空"
    }

    if (!data.job_type) {
      newErrors.job_type = "请选择任务类型"
    }

    if (data.schedule_type === "cron") {
      if (!data.cron_expression.trim()) {
        newErrors.cron_expression = "Cron表达式不能为空"
      } else if (!validateCronExpression(data.cron_expression)) {
        newErrors.cron_expression = "Cron表达式格式不正确"
      }
    } else {
      if (!data.interval_seconds || data.interval_seconds < 1) {
        newErrors.interval_seconds = "间隔时间必须大于0"
      }
    }

    // 验证任务配置
    if (data.job_type === "share_monitor") {
      const config = data.config as MonitorConfig

      if (!config.share_url?.trim()) {
        newErrors.config = {
          ...newErrors.config,
          share_url: "分享链接不能为空",
        }
      }

      if (!config.target_path?.trim()) {
        newErrors.config = {
          ...newErrors.config,
          target_path: "目标路径不能为空",
        }
      }

      if (config.check_interval < 1) {
        newErrors.config = {
          ...newErrors.config,
          check_interval: "检查间隔必须大于0",
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // 提交表单
  const handleSubmit = async () => {
    if (!validateForm()) {
      notify.error("请检查表单输入")
      return
    }

    try {
      setSubmitting(true)
      const data = formData()

      const requestData = {
        job_name: data.job_name,
        job_key: data.job_key,
        job_type: data.job_type,
        description: data.description,
        cron_expression:
          data.schedule_type === "cron" ? data.cron_expression : undefined,
        interval_seconds:
          data.schedule_type === "interval" ? data.interval_seconds : undefined,
        config: data.config,
      }

      let response
      if (props.mode === "create") {
        response = await createJob(requestData)
      } else {
        const jobId = getJobId()
        response = await updateJob(Number(jobId), requestData)
      }

      if (response.code === 200) {
        notify.success(
          props.mode === "create" ? "任务创建成功" : "任务更新成功",
        )

        // 如果有成功回调函数，调用它；否则导航到任务列表页面
        if (props.onSuccess) {
          props.onSuccess()
        } else {
          navigate("/@manage/infra-job")
        }
      } else {
        throw new Error(response.message || "操作失败")
      }
    } catch (err) {
      console.error("Failed to submit form:", err)
      notify.error("操作失败")
    } finally {
      setSubmitting(false)
    }
  }

  // 自动生成任务Key
  const generateKey = () => {
    const data = formData()
    if (data.job_name && data.job_type) {
      const key = generateJobKey(data.job_name, data.job_type)
      setFormData({ ...data, job_key: key })
    }
  }

  // 更新任务配置
  const updateJobConfig = (config: any) => {
    setFormData({
      ...formData(),
      config: config,
    })
  }

  // 处理任务类型变更
  const handleJobTypeChange = (newJobType: string) => {
    const newFormData = {
      ...formData(),
      job_type: newJobType,
      config: getDefaultConfig(newJobType),
    }

    setFormData(newFormData)

    // 自动生成Key
    if (props.mode === "create" && formData().job_name && newJobType) {
      const key = generateJobKey(formData().job_name, newJobType)
      setFormData((prev) => ({ ...prev, job_key: key }))
    }
  }

  // 初始化
  createEffect(() => {
    loadSupportedJobTypes()
    if (props.mode === "edit") {
      loadJobData()
    }
  })

  // 处理取消操作
  const handleCancel = () => {
    if (props.onSuccess) {
      // 如果有成功回调函数，说明是在弹窗中，直接调用回调关闭弹窗
      props.onSuccess()
    } else {
      // 否则导航到任务列表页面
      navigate("/@manage/infra-job")
    }
  }

  return (
    <Show
      when={!loading()}
      fallback={
        <Box p="$8" textAlign="center">
          <Spinner size="lg" />
          <Text mt="$4">加载中...</Text>
        </Box>
      }
    >
      <VStack spacing="$0" alignItems="stretch" h="100%">
        {/* 页面标题 */}
        <Box p="$4" borderBottom={`1px solid ${borderColor()}`} flexShrink={0}>
          <Text fontSize="$xl" fontWeight="$bold">
            {props.mode === "create" ? "创建任务" : "编辑任务"}
          </Text>
        </Box>

        {/* 表单内容区域 - 可滚动 */}
        <Box flex="1" overflowY="auto" p="$6">
          <VStack spacing="$6" alignItems="stretch">
            {/* 基本信息 */}
            <Box
              bg={bgColor()}
              borderRadius="$md"
              border={`1px solid ${borderColor()}`}
              overflow="hidden"
            >
              <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                <Text fontSize="$lg" fontWeight="$semibold">
                  基本信息
                </Text>
              </Box>
              <Box p="$4">
                <Grid templateColumns="repeat(2, 1fr)" gap="$4">
                  <GridItem>
                    <FormControl invalid={!!errors().job_name}>
                      <FormLabel>任务名称 *</FormLabel>
                      <Input
                        placeholder="请输入任务名称"
                        value={formData().job_name}
                        onInput={(e) => {
                          const value = e.currentTarget.value
                          setFormData({ ...formData(), job_name: value })
                          // 自动生成Key
                          if (
                            props.mode === "create" &&
                            value &&
                            formData().job_type
                          ) {
                            generateKey()
                          }
                        }}
                      />
                      <Show when={errors().job_name}>
                        <FormErrorMessage>{errors().job_name}</FormErrorMessage>
                      </Show>
                    </FormControl>
                  </GridItem>

                  <GridItem>
                    <FormControl invalid={!!errors().job_key}>
                      <FormLabel>任务Key *</FormLabel>
                      <HStack>
                        <Input
                          disabled={true}
                          placeholder="请输入任务Key"
                          value={formData().job_key}
                          onInput={(e) =>
                            setFormData({
                              ...formData(),
                              job_key: e.currentTarget.value,
                            })
                          }
                          readOnly={props.mode === "edit"}
                        />
                      </HStack>
                      <Show when={errors().job_key}>
                        <FormErrorMessage>{errors().job_key}</FormErrorMessage>
                      </Show>
                      <FormHelperText>
                        任务的唯一标识符，创建后不可修改
                      </FormHelperText>
                    </FormControl>
                  </GridItem>

                  <GridItem colSpan={2}>
                    <FormControl invalid={!!errors().job_type}>
                      <FormLabel>任务类型 *</FormLabel>
                      <Select
                        value={formData().job_type}
                        onChange={(value) => handleJobTypeChange(value)}
                        disabled={props.mode === "edit"}
                      >
                        <SelectTrigger>
                          <SelectPlaceholder>请选择任务类型</SelectPlaceholder>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectListbox>
                            <For each={supportedJobTypes()}>
                              {(type) => (
                                <SelectOption value={type}>
                                  <SelectOptionText>
                                    {type === "share_monitor"
                                      ? "分享监控"
                                      : type === "cleanup"
                                        ? "清理任务"
                                        : type === "sync"
                                          ? "同步任务"
                                          : type === "backup"
                                            ? "备份任务"
                                            : type}
                                  </SelectOptionText>
                                </SelectOption>
                              )}
                            </For>
                          </SelectListbox>
                        </SelectContent>
                      </Select>
                      <Show when={errors().job_type}>
                        <FormErrorMessage>{errors().job_type}</FormErrorMessage>
                      </Show>
                    </FormControl>
                  </GridItem>

                  <GridItem colSpan={2}>
                    <FormControl>
                      <FormLabel>任务描述</FormLabel>
                      <Textarea
                        placeholder="请输入任务描述"
                        value={formData().description}
                        onInput={(e) =>
                          setFormData({
                            ...formData(),
                            description: e.currentTarget.value,
                          })
                        }
                        rows={3}
                      />
                    </FormControl>
                  </GridItem>
                </Grid>
              </Box>
            </Box>

            {/* 调度配置 */}
            <Box
              bg={bgColor()}
              borderRadius="$md"
              border={`1px solid ${borderColor()}`}
              overflow="hidden"
            >
              <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                <Text fontSize="$lg" fontWeight="$semibold">
                  调度配置
                </Text>
              </Box>
              <Box p="$4">
                <VStack spacing="$4" alignItems="stretch">
                  <FormControl>
                    <FormLabel>调度类型</FormLabel>
                    <Select
                      value={formData().schedule_type}
                      onChange={(value) =>
                        setFormData({
                          ...formData(),
                          schedule_type: value as "cron" | "interval",
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectListbox>
                          <SelectOption value="cron">
                            <SelectOptionText>Cron表达式</SelectOptionText>
                          </SelectOption>
                          <SelectOption value="interval">
                            <SelectOptionText>固定间隔</SelectOptionText>
                          </SelectOption>
                        </SelectListbox>
                      </SelectContent>
                    </Select>
                  </FormControl>

                  <Show when={formData().schedule_type === "cron"}>
                    <FormControl invalid={!!errors().cron_expression}>
                      <FormLabel>Cron表达式 *</FormLabel>
                      <Input
                        placeholder="0 */30 * * * *"
                        value={formData().cron_expression}
                        onInput={(e) =>
                          setFormData({
                            ...formData(),
                            cron_expression: e.currentTarget.value,
                          })
                        }
                      />
                      <Show when={errors().cron_expression}>
                        <FormErrorMessage>
                          {errors().cron_expression}
                        </FormErrorMessage>
                      </Show>
                      <FormHelperText>
                        格式: 秒 分 时 日 月 周，例如 "0 */30 * * * *"
                        表示每30分钟执行一次
                        <br />
                        解析结果:{" "}
                        {parseCronExpression(formData().cron_expression)}
                      </FormHelperText>
                    </FormControl>
                  </Show>

                  <Show when={formData().schedule_type === "interval"}>
                    <FormControl invalid={!!errors().interval_seconds}>
                      <FormLabel>执行间隔（秒）*</FormLabel>
                      <Input
                        type="number"
                        placeholder="1800"
                        value={formData().interval_seconds}
                        onInput={(e) => {
                          const value = parseInt(e.currentTarget.value) || 0
                          setFormData({
                            ...formData(),
                            interval_seconds: value,
                          })
                        }}
                        min={1}
                        max={86400}
                      />
                      <Show when={errors().interval_seconds}>
                        <FormErrorMessage>
                          {errors().interval_seconds}
                        </FormErrorMessage>
                      </Show>
                      <FormHelperText>
                        执行间隔时间，范围: 1-86400秒（1秒-1天）
                      </FormHelperText>
                    </FormControl>
                  </Show>
                </VStack>
              </Box>
            </Box>

            {/* 任务配置 */}
            <JobConfigForm
              jobType={formData().job_type}
              config={formData().config}
              errors={errors().config}
              onChange={updateJobConfig}
            />
          </VStack>
        </Box>

        {/* 底部按钮区域 */}
        <Box
          p="$6"
          borderTop={`1px solid ${borderColor()}`}
          bg={bgColor()}
          flexShrink={0}
        >
          <HStack justifyContent="flex-end" spacing="$3">
            <Button variant="outline" leftIcon={<BsX />} onClick={handleCancel}>
              取消
            </Button>
            <Button
              colorScheme="primary"
              leftIcon={<BsCheck />}
              loading={submitting()}
              onClick={handleSubmit}
            >
              {props.mode === "create" ? "创建任务" : "保存更改"}
            </Button>
          </HStack>
        </Box>
      </VStack>
    </Show>
  )
}

export default JobForm
