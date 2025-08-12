import {
  Checkbox,
  createDisclosure,
  HStack,
  Input,
  Text,
  VStack,
} from "@hope-ui/solid"
import { useFetch, useT } from "~/hooks"
import { bus, fsArchiveDecompress, handleRespWithNotifySuccess } from "~/utils"
import {
  getManageCurrentPath,
  refreshManageView,
} from "~/utils/managePathUtils"
import { batch, createSignal, onCleanup } from "solid-js"
import { ModalFolderChoose } from "~/components"
import { selectedObjs } from "~/store"

export const Decompress = () => {
  const t = useT()
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [loading, ok] = useFetch(fsArchiveDecompress)
  const [archivePass, setArchivePass] = createSignal("")
  const [innerPath, setInnerPath] = createSignal("/")
  const [cacheFull, setCacheFull] = createSignal(false)
  const [putIntoNewDir, setPutIntoNewDir] = createSignal(false)
  const handler = (name: string) => {
    if (name === "decompress") {
      batch(() => {
        setArchivePass("")
        setInnerPath("/")
        setCacheFull(false)
        setPutIntoNewDir(false)
      })
      onOpen()
    }
  }
  const extractHandler = (path: string, pass: string) => {
    batch(() => {
      setInnerPath(path)
      setArchivePass(pass)
    })
    onOpen()
  }
  bus.on("tool", handler)
  bus.on("extract", extractHandler)
  onCleanup(() => {
    bus.off("tool", handler)
    bus.off("extract", extractHandler)
  })
  const header = () => {
    if (innerPath() === "/") {
      return t("home.toolbar.choose_dst_folder")
    }
    return t("home.toolbar.archive.extract_header", { path: innerPath() })
  }
  const getPathAndName = () => {
    let path = getManageCurrentPath()
    if (innerPath() === "/") {
      return { path: path, name: selectedObjs().map((o) => o.name) }
    } else {
      let idx = path.lastIndexOf("/")
      return { path: path.slice(0, idx), name: [path.slice(idx + 1)] }
    }
  }
  return (
    <ModalFolderChoose
      header={header()}
      opened={isOpen()}
      onClose={onClose}
      loading={loading()}
      onSubmit={async (dst) => {
        const { path, name } = getPathAndName()
        const resp = await ok(
          path,
          dst,
          name,
          archivePass(),
          innerPath(),
          cacheFull(),
          putIntoNewDir(),
        )
        handleRespWithNotifySuccess(resp, () => {
          refreshManageView(undefined, true)
          onClose()
        })
      }}
      footerSlot={
        <VStack w="$full" spacing="$2" alignItems="start">
          <HStack w="$full" spacing="$2">
            <Text fontSize="$sm" color="$neutral11">
              {t("home.toolbar.archive.password")}:
            </Text>
            <Input
              size="sm"
              value={archivePass()}
              onInput={(e) => setArchivePass(e.currentTarget.value)}
              placeholder={t("home.toolbar.archive.password_placeholder")}
            />
          </HStack>
          <Checkbox
            checked={cacheFull()}
            onChange={(e) => setCacheFull(e.target.checked)}
          >
            {t("home.toolbar.archive.cache_full")}
          </Checkbox>
          <Checkbox
            checked={putIntoNewDir()}
            onChange={(e) => setPutIntoNewDir(e.target.checked)}
          >
            {t("home.toolbar.archive.put_into_new_dir")}
          </Checkbox>
        </VStack>
      }
    />
  )
}
