// import { Component, For, Show, createSignal } from "solid-js"
// import {
//   VStack,
//   HStack,
//   Box,
//   Button,
//   Text,
//   Input,
//   Select,
//   SelectTrigger,
//   SelectPlaceholder,
//   SelectValue,
//   SelectContent,
//   SelectListbox,
//   SelectOption,
//   SelectOptionText,
//   FormControl,
//   FormLabel,
//   FormErrorMessage,
//   FormHelperText,
//   Grid,
//   GridItem,
//   Divider,
//   Switch,
//   Alert,
//   AlertIcon,
//   AlertDescription,
//   useColorModeValue,
// } from "@hope-ui/solid"
// import { BsPlus, BsTrash } from "solid-icons/bs"
// import {
//   MonitorConfig,
//   ShareMonitorTarget,
//   JobFormErrors,
// } from "~/types/infra-job"

// interface MonitorConfigFormProps {
//   config: MonitorConfig
//   errors?: JobFormErrors["monitor_config"]
//   onChange: (config: MonitorConfig) => void
// }

// const MonitorConfigForm: Component<MonitorConfigFormProps> = (props) => {
//   // 高级选项显示状态
//   const [showAdvancedOptions, setShowAdvancedOptions] = createSignal(true)

//   // 颜色主题
//   const bgColor = useColorModeValue("white", "neutral.800")
//   const borderColor = useColorModeValue("neutral.200", "neutral.600")

//   // 添加分享链接
//   const addShareUrl = () => {
//     const newTarget: ShareMonitorTarget = {
//       share_url: "",
//       password: "",
//       last_checksum: "",
//       last_check: null,
//       file_snapshot: {},
//     }
//     props.onChange({
//       ...props.config,
//       share_urls: [...props.config.share_urls, newTarget],
//     })
//   }

//   // 删除分享链接
//   const removeShareUrl = (index: number) => {
//     const newShareUrls = props.config.share_urls.filter((_, i) => i !== index)
//     props.onChange({
//       ...props.config,
//       share_urls: newShareUrls,
//     })
//   }

//   // 更新分享链接
//   const updateShareUrl = (index: number, field: keyof ShareMonitorTarget, value: string) => {
//     const newShareUrls = [...props.config.share_urls]
//     newShareUrls[index] = { ...newShareUrls[index], [field]: value }
//     props.onChange({
//       ...props.config,
//       share_urls: newShareUrls,
//     })
//   }

//   // 更新配置字段
//   const updateConfig = (field: keyof MonitorConfig, value: any) => {
//     props.onChange({
//       ...props.config,
//       [field]: value,
//     })
//   }

//   return (
//     <Box bg={bgColor()} borderRadius="$md" border={`1px solid ${borderColor()}`} overflow="hidden">
//       <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
//         <HStack justifyContent="space-between" alignItems="center">
//           <Text fontSize="$lg" fontWeight="$semibold">监控配置</Text>
//           <Button
//             size="sm"
//             leftIcon={<BsPlus />}
//             onClick={addShareUrl}
//           >
//             添加分享链接
//           </Button>
//         </HStack>
//       </Box>
//       <Box p="$4">
//         <VStack spacing="$6" alignItems="stretch">
//           {/* 分享链接列表 */}
//           <Show when={props.config.share_urls.length > 0} fallback={
//             <Alert status="info">
//               <AlertIcon />
//               <AlertDescription>
//                 请添加至少一个分享链接进行监控
//               </AlertDescription>
//             </Alert>
//           }>
//             <VStack spacing="$4" alignItems="stretch">
//               <For each={props.config.share_urls}>
//                 {(shareUrl, index) => (
//                   <Box
//                     p="$4"
//                     border={`1px solid ${borderColor}`}
//                     borderRadius="$md"
//                     bg={bgColor()}
//                   >
//                     <HStack justifyContent="space-between" alignItems="start" mb="$4">
//                       <Text fontWeight="$medium">分享链接 #{index() + 1}</Text>
//                       <Button
//                         size="sm"
//                         variant="ghost"
//                         colorScheme="danger"
//                         leftIcon={<BsTrash />}
//                         onClick={() => removeShareUrl(index())}
//                       >
//                         删除
//                       </Button>
//                     </HStack>

//                     <Grid templateColumns="repeat(2, 1fr)" gap="$4">
//                       <GridItem colSpan={2}>
//                         <FormControl>
//                           <FormLabel>分享链接 *</FormLabel>
//                           <Input
//                             placeholder="https://pan.quark.cn/s/abc123"
//                             value={shareUrl.share_url}
//                             onInput={(e) => updateShareUrl(index(), "share_url", e.currentTarget.value)}
//                           />
//                         </FormControl>
//                       </GridItem>

//                       <GridItem>
//                         <FormControl>
//                           <FormLabel>提取码</FormLabel>
//                           <Input
//                             placeholder="1234"
//                             value={shareUrl.password}
//                             onInput={(e) => updateShareUrl(index(), "password", e.currentTarget.value)}
//                           />
//                         </FormControl>
//                       </GridItem>
//                     </Grid>
//                   </Box>
//                 )}
//               </For>
//             </VStack>
//           </Show>

//           <Show when={props.errors?.share_urls}>
//             <Alert status="danger">
//               <AlertIcon />
//               <AlertDescription>{props.errors?.share_urls}</AlertDescription>
//             </Alert>
//           </Show>

//           <Divider />

//           {/* 转存配置 */}
//           <Grid templateColumns="repeat(2, 1fr)" gap="$4">
//             <GridItem>
//               <FormControl invalid={!!props.errors?.target_path}>
//                 <FormLabel>目标路径 *</FormLabel>
//                 <Input
//                   placeholder="/downloads/auto"
//                   value={props.config.target_path}
//                   onInput={(e) => updateConfig("target_path", e.currentTarget.value)}
//                 />
//                 <Show when={props.errors?.target_path}>
//                   <FormErrorMessage>{props.errors?.target_path}</FormErrorMessage>
//                 </Show>
//               </FormControl>
//             </GridItem>

//             <GridItem>
//               <FormControl>
//                 <FormLabel>目标存储路径</FormLabel>
//                 <Input
//                   placeholder="/auto"
//                   value={props.config.target_req_path}
//                   onInput={(e) => updateConfig("target_req_path", e.currentTarget.value)}
//                 />
//               </FormControl>
//             </GridItem>

//             <GridItem>
//               <FormControl invalid={!!props.errors?.check_interval}>
//                 <FormLabel>检查间隔（分钟）*</FormLabel>
//                 <Input
//                   type="number"
//                   placeholder="30"
//                   value={props.config.check_interval}
//                   onInput={(e) => {
//                     const value = parseInt(e.currentTarget.value) || 0
//                     updateConfig("check_interval", value)
//                   }}
//                   min={1}
//                   max={1440}
//                 />
//                 <Show when={props.errors?.check_interval}>
//                   <FormErrorMessage>{props.errors?.check_interval}</FormErrorMessage>
//                 </Show>
//               </FormControl>
//             </GridItem>

//             <GridItem>
//               <FormControl>
//                 <FormLabel>目标目录ID</FormLabel>
//                 <Input
//                   placeholder="dir_123"
//                   value={props.config.target_dir_id}
//                   onInput={(e) => updateConfig("target_dir_id", e.currentTarget.value)}
//                 />
//               </FormControl>
//             </GridItem>
//           </Grid>

//           {/* 高级选项 */}
//           <VStack spacing="$4" alignItems="stretch">
//             <HStack justifyContent="space-between" alignItems="center">
//               <Text fontSize="$md" fontWeight="$medium">高级选项</Text>
//               <HStack spacing="$3" alignItems="center">
//                 <Text fontSize="$sm" color={showAdvancedOptions() ? "success.500" : "neutral.500"}>
//                   {showAdvancedOptions() ? "已展开" : "已收起"}
//                 </Text>
//                 <Switch
//                   checked={showAdvancedOptions()}
//                   onChange={(e) => setShowAdvancedOptions(e.currentTarget.checked)}
//                   colorScheme="success"
//                 />
//               </HStack>
//             </HStack>

//             <Show when={showAdvancedOptions()}>
//               <VStack spacing="$4" alignItems="stretch">
//                 <HStack spacing="$6">
//                   <FormControl>
//                     <HStack spacing="$3" alignItems="center">
//                       <Switch
//                         checked={props.config.auto_transfer}
//                         onChange={(e) => updateConfig("auto_transfer", e.currentTarget.checked)}
//                       />
//                       <FormLabel mb="0">自动转存</FormLabel>
//                     </HStack>
//                   </FormControl>

//                   <FormControl>
//                     <HStack spacing="$3" alignItems="center">
//                       <Switch
//                         checked={props.config.only_new_files}
//                         onChange={(e) => updateConfig("only_new_files", e.currentTarget.checked)}
//                       />
//                       <FormLabel mb="0">只监控新文件</FormLabel>
//                     </HStack>
//                   </FormControl>
//                 </HStack>

//                 <Grid templateColumns="repeat(3, 1fr)" gap="$4">
//                   <GridItem>
//                     <FormControl>
//                       <FormLabel>文件扩展名过滤</FormLabel>
//                       <Input
//                         placeholder=".mp4,.mkv,.avi"
//                         value={props.config.file_extensions.join(",")}
//                         onInput={(e) => {
//                           const extensions = e.currentTarget.value
//                             .split(",")
//                             .map(ext => ext.trim())
//                             .filter(ext => ext)
//                           updateConfig("file_extensions", extensions)
//                         }}
//                       />
//                       <FormHelperText>用逗号分隔多个扩展名</FormHelperText>
//                     </FormControl>
//                   </GridItem>

//                   <GridItem>
//                     <FormControl>
//                       <FormLabel>最小文件大小（字节）</FormLabel>
//                       <Input
//                         type="number"
//                         placeholder="0"
//                         value={props.config.min_file_size}
//                         onInput={(e) => {
//                           const value = parseInt(e.currentTarget.value) || 0
//                           updateConfig("min_file_size", value)
//                         }}
//                         min={0}
//                       />
//                     </FormControl>
//                   </GridItem>

//                   <GridItem>
//                     <FormControl>
//                       <FormLabel>最大文件大小（字节）</FormLabel>
//                       <Input
//                         type="number"
//                         placeholder="0"
//                         value={props.config.max_file_size}
//                         onInput={(e) => {
//                           const value = parseInt(e.currentTarget.value) || 0
//                           updateConfig("max_file_size", value)
//                         }}
//                         min={0}
//                       />
//                       <FormHelperText>0表示不限制</FormHelperText>
//                     </FormControl>
//                   </GridItem>
//                 </Grid>
//               </VStack>
//             </Show>
//           </VStack>
//         </VStack>
//       </Box>
//     </Box>
//   )
// }

// export default MonitorConfigForm
