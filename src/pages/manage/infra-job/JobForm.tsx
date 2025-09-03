import { Component, createSignal, For, Show, onMount } from "solid-js"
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
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  FormControl,
  FormLabel,
  FormErrorMessage,
  FormHelperText,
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
import { createStore } from "solid-js/store"

interface JobFormProps {
  mode: "create" | "edit"
  onSuccess?: () => void
  jobId?: string
}

const JobForm: Component<JobFormProps> = (props) => {
  const navigate = useNavigate()
  const params = useParams()

  const getJobId = () => props.jobId || params.id

  const getDefaultConfig = (jobType: string): any => {
    switch (jobType) {
      case "share_monitor":
        return {
          share_url: "",
          password: "",
          target_path: "",
          target_req_path: "",
          target_dir_id: "",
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

  // Use store for stable field-level updates (prevents input remounts)
  const [form, setForm] = createStore<JobFormData>({
    job_name: "",
    job_key: "",
    job_type: "share_monitor",
    description: "",
    schedule_type: "cron",
    cron_expression: "0 */30 * * * *",
    interval_seconds: 1800,
    config: getDefaultConfig("share_monitor"),
  })

  const [errors, setErrors] = createSignal<JobFormErrors>({})
  const [loading, setLoading] = createSignal(false)
  const [submitting, setSubmitting] = createSignal(false)
  const [supportedJobTypes, setSupportedJobTypes] = createSignal<string[]>([])

  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  const loadSupportedJobTypes = async () => {
    try {
      const response = await getSupportedJobTypes()
      if (response.code === 200 && response.data) {
        setSupportedJobTypes(response.data.job_types)
      }
    } catch (err) {
      console.error("Failed to load supported job types:")
    }
  }

  const loadJobData = async () => {
    const jobId = getJobId()
    if (props.mode !== "edit" || !jobId) return

    try {
      setLoading(true)
      const response = await getJob(Number(jobId))
      if (response.code === 200 && response.data) {
        const job = response.data
        const config = job.config || getDefaultConfig(job.job_type)
        if (job.job_type === "share_monitor") {
          config.share_url = job.config?.share_url || ""
          config.password = job.config?.password || ""
        }
        setForm({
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
      notify.error("获取任务数据失败")
      navigate("/@manage/infra-job")
    } finally {
      setLoading(false)
    }
  }

  const validateForm = (): boolean => {
    const newErrors: JobFormErrors = {}

    if (!form.job_name.trim()) newErrors.job_name = "任务名称不能为空"
    if (!form.job_key.trim()) newErrors.job_key = "任务Key不能为空"
    if (!form.job_type) newErrors.job_type = "请选择任务类型"

    if (form.schedule_type === "cron") {
      if (!form.cron_expression.trim())
        newErrors.cron_expression = "Cron表达式不能为空"
      else if (!validateCronExpression(form.cron_expression))
        newErrors.cron_expression = "Cron表达式格式不正确"
    } else {
      if (!form.interval_seconds || form.interval_seconds < 1)
        newErrors.interval_seconds = "间隔时间必须大于0"
    }

    if (form.job_type === "share_monitor") {
      const cfg = form.config as MonitorConfig
      if (!cfg.share_url?.trim())
        newErrors.config = {
          ...newErrors.config,
          share_url: "分享链接不能为空",
        }
      if (!cfg.target_path?.trim())
        newErrors.config = {
          ...newErrors.config,
          target_path: "目标路径不能为空",
        }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      notify.error("请检查表单输入")
      return
    }

    try {
      setSubmitting(true)
      const requestData = {
        job_name: form.job_name,
        job_key: form.job_key,
        job_type: form.job_type,
        description: form.description,
        cron_expression:
          form.schedule_type === "cron" ? form.cron_expression : undefined,
        interval_seconds:
          form.schedule_type === "interval" ? form.interval_seconds : undefined,
        config: form.config,
      }
      let response
      if (props.mode === "create") response = await createJob(requestData)
      else response = await updateJob(Number(getJobId()), requestData)

      if (response.code === 200) {
        notify.success(
          props.mode === "create" ? "任务创建成功" : "任务更新成功",
        )
        props.onSuccess ? props.onSuccess() : navigate("/@manage/infra-job")
      } else {
        throw new Error(response.message || "操作失败")
      }
    } catch (err) {
      notify.error("操作失败")
    } finally {
      setSubmitting(false)
    }
  }

  const generateKey = () => {
    if (form.job_name && form.job_type) {
      setForm("job_key", generateJobKey(form.job_name, form.job_type))
    }
  }

  const handleJobTypeChange = (newJobType: string) => {
    setForm({ job_type: newJobType, config: getDefaultConfig(newJobType) })
    if (props.mode === "create" && form.job_name && newJobType) {
      setForm("job_key", generateJobKey(form.job_name, newJobType))
    }
  }

  onMount(() => {
    loadSupportedJobTypes()
    if (props.mode === "edit") loadJobData()
  })

  const handleCancel = () => {
    props.onSuccess ? props.onSuccess() : navigate("/@manage/infra-job")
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
        <Box p="$4" borderBottom={`1px solid ${borderColor()}`} flexShrink={0}>
          <Text fontSize="$xl" fontWeight="$bold">
            {props.mode === "create" ? "创建任务" : "编辑任务"}
          </Text>
        </Box>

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
                <VStack spacing="$4" alignItems="stretch">
                  <FormControl invalid={!!errors().job_name}>
                    <FormLabel>任务名称 *</FormLabel>
                    <Input
                      placeholder="请输入任务名称"
                      value={form.job_name}
                      onInput={(e) =>
                        setForm("job_name", e.currentTarget.value)
                      }
                    />
                    <Show when={errors().job_name}>
                      <FormErrorMessage>{errors().job_name}</FormErrorMessage>
                    </Show>
                  </FormControl>

                  <FormControl invalid={!!errors().job_key}>
                    <FormLabel>任务 Key *</FormLabel>
                    <HStack spacing="$3">
                      <Input
                        placeholder="自动生成或手动输入"
                        value={form.job_key}
                        onInput={(e) =>
                          setForm("job_key", e.currentTarget.value)
                        }
                      />
                      <Button onClick={generateKey} variant="outline">
                        生成
                      </Button>
                    </HStack>
                    <Show when={errors().job_key}>
                      <FormErrorMessage>{errors().job_key}</FormErrorMessage>
                    </Show>
                  </FormControl>

                  <FormControl invalid={!!errors().job_type}>
                    <FormLabel>任务类型 *</FormLabel>
                    <Select
                      value={form.job_type}
                      onChange={(value) => handleJobTypeChange(value as string)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectListbox>
                          <For each={supportedJobTypes()}>
                            {(type) => (
                              <SelectOption value={type}>
                                <SelectOptionText>{type}</SelectOptionText>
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

                  <FormControl>
                    <FormLabel>描述</FormLabel>
                    <Textarea
                      placeholder="任务描述（可选）"
                      value={form.description}
                      onInput={(e) =>
                        setForm("description", e.currentTarget.value)
                      }
                    />
                  </FormControl>
                </VStack>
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
                      value={form.schedule_type}
                      onChange={(v) =>
                        setForm("schedule_type", v as "cron" | "interval")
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

                  <Show when={form.schedule_type === "cron"}>
                    <FormControl invalid={!!errors().cron_expression}>
                      <FormLabel>Cron表达式 *</FormLabel>
                      <Input
                        placeholder="0 */30 * * * *"
                        value={form.cron_expression}
                        onInput={(e) =>
                          setForm("cron_expression", e.currentTarget.value)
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
                        解析结果: {parseCronExpression(form.cron_expression)}
                      </FormHelperText>
                    </FormControl>
                  </Show>

                  <Show when={form.schedule_type === "interval"}>
                    <FormControl invalid={!!errors().interval_seconds}>
                      <FormLabel>执行间隔（秒）*</FormLabel>
                      <Input
                        type="number"
                        placeholder="1800"
                        value={form.interval_seconds}
                        onInput={(e) =>
                          setForm(
                            "interval_seconds",
                            parseInt(e.currentTarget.value) || 0,
                          )
                        }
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
              jobType={form.job_type}
              config={form.config}
              errors={errors().config}
              onChange={(cfg) => setForm("config", cfg)}
              // @ts-ignore - JobConfigForm has optional setField
              setField={(field: keyof MonitorConfig, value: any) =>
                setForm("config", field as any, value)
              }
            />
          </VStack>
        </Box>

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
