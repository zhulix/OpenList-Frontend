import { createDisclosure } from "@hope-ui/solid"
import { onCleanup } from "solid-js"
import { ModalFolderChoose } from "~/components"
import { useFetch, useT } from "~/hooks"
import { bus, fsRecursiveMove, handleRespWithNotifySuccess } from "~/utils"
import {
  getManageCurrentPath,
  refreshManageView,
} from "~/utils/managePathUtils"

export const RecursiveMove = () => {
  const t = useT()
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [loading, ok] = useFetch(fsRecursiveMove)
  const handler = (name: string) => {
    if (name === "recursiveMove") {
      onOpen()
    }
  }
  bus.on("tool", handler)
  onCleanup(() => {
    bus.off("tool", handler)
  })
  return (
    <ModalFolderChoose
      header={t("home.toolbar.choose_dst_folder")}
      opened={isOpen()}
      onClose={onClose}
      loading={loading()}
      onSubmit={async (dst) => {
        const resp = await ok(getManageCurrentPath(), dst)
        handleRespWithNotifySuccess(resp, () => {
          refreshManageView(undefined, true)
          onClose()
        })
      }}
    />
  )
}
