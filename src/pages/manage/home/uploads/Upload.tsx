import {
  VStack,
  Heading,
  HStack,
  IconButton,
  Checkbox,
  Text,
  Badge,
  Progress,
  ProgressIndicator,
  Button,
  Stack,
} from "@hope-ui/solid"
import { createSignal, For, Show } from "solid-js"
import { useT } from "~/hooks"
import { getMainColor } from "~/store"
import {
  RiDocumentFolderUploadFill,
  RiDocumentFileUploadFill,
} from "solid-icons/ri"
import { getFileSize } from "~/utils"
import { asyncPool } from "~/utils/async_pool"
import { createStore } from "solid-js/store"
import { UploadFileProps, StatusBadge } from "./types"
import { File2Upload, traverseFileTree } from "./util"
import { SelectWrapper } from "~/components"
import { getUploads } from "~/pages/home/uploads/uploads"
import {
  getManageCurrentPath,
  pathJoin,
  refreshManageView,
} from "~/utils/managePathUtils"

const UploadFile = (props: UploadFileProps) => {
  const t = useT()
  return (
    <VStack
      w="$full"
      spacing="$1"
      rounded="$lg"
      border="1px solid $neutral7"
      alignItems="start"
      p="$2"
      _hover={{
        border: `1px solid ${getMainColor()}`,
      }}
    >
      <Text
        css={{
          wordBreak: "break-all",
        }}
      >
        {props.path}
      </Text>
      <HStack spacing="$2">
        <Badge colorScheme={StatusBadge[props.status]}>
          {t(`home.upload.${props.status}`)}
        </Badge>
        <Text>{getFileSize(props.speed)}/s</Text>
      </HStack>
      <Progress
        w="$full"
        trackColor="$info3"
        color="$info9"
        value={props.progress}
        size="sm"
      >
        <ProgressIndicator />
      </Progress>
      <Show when={props.msg}>
        <Text color="$danger9" fontSize="$sm">
          {props.msg}
        </Text>
      </Show>
    </VStack>
  )
}

const Upload = () => {
  const t = useT()
  // Use manage-specific path management instead of URL-based routing
  const [drag, setDrag] = createSignal(false)
  const [uploading, setUploading] = createSignal(false)
  const [asTask, setAsTask] = createSignal(false)
  const [overwrite, setOverwrite] = createSignal(false)
  const [rapid, setRapid] = createSignal(true)
  const [uploadFiles, setUploadFiles] = createStore<{
    uploads: UploadFileProps[]
  }>({
    uploads: [],
  })
  const allDone = () => {
    return uploadFiles.uploads.every(({ status }) =>
      ["success", "error"].includes(status),
    )
  }
  let fileInput: HTMLInputElement
  let folderInput: HTMLInputElement
  const handleAddFiles = async (files: File[]) => {
    if (files.length === 0) return
    setUploading(true)
    for (const file of files) {
      const upload = File2Upload(file)
      setUploadFiles("uploads", (uploads) => [...uploads, upload])
    }
    for await (const ms of asyncPool(3, files, handleFile)) {
      console.log(ms)
    }
    // Use manage-specific refresh instead of URL-based refresh
    refreshManageView(undefined, true)
  }
  const setUpload = (path: string, key: keyof UploadFileProps, value: any) => {
    setUploadFiles("uploads", (upload) => upload.path === path, key, value)
  }
  const uploaders = getUploads()
  const [curUploader, setCurUploader] = createSignal(uploaders[0])
  const handleFile = async (file: File) => {
    const path = file.webkitRelativePath ? file.webkitRelativePath : file.name
    setUpload(path, "status", "uploading")
    // Use manage-specific path management instead of pathname()
    const uploadPath = pathJoin(getManageCurrentPath(), path)
    try {
      const err = await curUploader().upload(
        uploadPath,
        file,
        (key, value) => {
          setUpload(path, key, value)
        },
        asTask(),
        overwrite(),
        rapid(),
      )
      if (!err) {
        setUpload(path, "status", "success")
        setUpload(path, "progress", 100)
      } else {
        setUpload(path, "status", "error")
        setUpload(path, "msg", err.message)
      }
    } catch (e: any) {
      console.error(e)
      setUpload(path, "status", "error")
      setUpload(path, "msg", e.message)
    }
  }
  const handleDrop = async (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const files: File[] = []
    if (e.dataTransfer?.items) {
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i]
        if (item.kind === "file") {
          const entry = item.webkitGetAsEntry()
          if (entry) {
            if (entry.isFile) {
              const file = item.getAsFile()
              if (file) {
                files.push(file)
              }
            } else if (entry.isDirectory) {
              const dirFiles = await traverseFileTree(entry)
              files.push(...dirFiles)
            }
          }
        }
      }
    } else if (e.dataTransfer?.files) {
      for (let i = 0; i < e.dataTransfer.files.length; i++) {
        files.push(e.dataTransfer.files[i])
      }
    }
    await handleAddFiles(files)
  }
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
  }
  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault()
    setDrag(true)
  }
  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    if (e.relatedTarget === null) {
      setDrag(false)
    }
  }
  return (
    <VStack
      w="$full"
      spacing="$4"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      p="$4"
      rounded="$lg"
      border={drag() ? "2px dashed $info9" : "2px dashed $neutral7"}
      bg={drag() ? "$info3" : "$neutral2"}
      transition="all 0.2s"
    >
      <Heading size="lg" textAlign="center">
        {t("home.upload.upload_files_to", {
          path: getManageCurrentPath(),
        })}
      </Heading>

      <Show when={!uploading()}>
        <HStack spacing="$8" justifyContent="center">
          <VStack spacing="$2" alignItems="center">
            <IconButton
              compact
              size="xl"
              aria-label={t("home.upload.upload_folder")}
              icon={<RiDocumentFolderUploadFill size="1.2em" />}
              onClick={() => {
                folderInput.click()
              }}
            />
            <Text fontSize="$sm" color="$neutral11" textAlign="center">
              {t("home.upload.upload_folder")}
            </Text>
          </VStack>

          <VStack spacing="$2" alignItems="center">
            <IconButton
              compact
              size="xl"
              aria-label={t("home.upload.upload_files")}
              icon={<RiDocumentFileUploadFill size="1.2em" />}
              onClick={() => {
                fileInput.click()
              }}
            />
            <Text fontSize="$sm" color="$neutral11" textAlign="center">
              {t("home.upload.upload_files")}
            </Text>
          </VStack>
        </HStack>
        <Stack
          spacing={{ "@initial": "$2", "@md": "$4" }}
          direction={{ "@initial": "column", "@md": "row" }}
        >
          <Checkbox
            checked={asTask()}
            onChange={() => {
              setAsTask(!asTask())
            }}
          >
            {t("home.upload.add_as_task")}
          </Checkbox>
          <Checkbox
            checked={overwrite()}
            onChange={() => {
              setOverwrite(!overwrite())
            }}
          >
            {t("home.conflict_policy.overwrite_existing")}
          </Checkbox>
          <Checkbox
            checked={rapid()}
            onChange={() => {
              setRapid(!rapid())
            }}
          >
            {t("home.upload.rapid_upload")}
          </Checkbox>
        </Stack>
      </Show>

      <Show when={uploading()}>
        <VStack w="$full" spacing="$2">
          <Heading size="lg">{t("home.upload.uploading")}</Heading>
          <For each={uploadFiles.uploads}>
            {(upload) => <UploadFile {...upload} />}
          </For>
          <Show when={allDone()}>
            <Button
              onClick={() => {
                setUploading(false)
                setUploadFiles("uploads", [])
              }}
            >
              {t("home.upload.done")}
            </Button>
          </Show>
        </VStack>
      </Show>

      <input
        ref={fileInput!}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={async (e) => {
          const files = Array.from(e.target.files || [])
          await handleAddFiles(files)
          e.target.value = ""
        }}
      />
      <input
        ref={folderInput!}
        type="file"
        {...({ webkitdirectory: true } as any)}
        style={{ display: "none" }}
        onChange={async (e) => {
          const files = Array.from(e.target.files || [])
          await handleAddFiles(files)
          e.target.value = ""
        }}
      />

      <Show when={uploaders.length > 1}>
        <SelectWrapper
          value={curUploader().name}
          onChange={(value) => {
            const uploader = uploaders.find((u) => u.name === value)
            if (uploader) {
              setCurUploader(uploader)
            }
          }}
          options={uploaders.map((u) => ({ value: u.name, label: u.name }))}
        />
      </Show>
    </VStack>
  )
}

export default Upload
