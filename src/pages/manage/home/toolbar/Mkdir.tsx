import { createDisclosure } from "@hope-ui/solid"
import { ModalInput } from "~/components"
import { useFetch } from "~/hooks"
import { bus, fsMkdir, handleRespWithNotifySuccess } from "~/utils"
import {
  getManageCurrentPath,
  pathJoin,
  refreshManageView,
} from "~/utils/managePathUtils"
import { onCleanup } from "solid-js"

export const Mkdir = () => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const [loading, ok] = useFetch(fsMkdir)
  const handler = (name: string) => {
    if (name === "mkdir") {
      onOpen()
    }
  }
  bus.on("tool", handler)
  onCleanup(() => {
    bus.off("tool", handler)
  })
  return (
    <ModalInput
      title="home.toolbar.input_dir_name"
      opened={isOpen()}
      onClose={onClose}
      loading={loading()}
      onSubmit={async (name) => {
        const resp = await ok(pathJoin(getManageCurrentPath(), name))
        handleRespWithNotifySuccess(resp, () => {
          refreshManageView(undefined, true)
          onClose()
        })
      }}
    />
  )
}
