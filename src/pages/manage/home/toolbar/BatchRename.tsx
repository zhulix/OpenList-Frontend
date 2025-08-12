import { createDisclosure } from "@hope-ui/solid"
import { onCleanup } from "solid-js"
import { ModalWrapper } from "./ModalWrapper"
import { bus } from "~/utils"

export const BatchRename = () => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const handler = (name: string) => {
    if (name === "batchRename") {
      onOpen()
    }
  }
  bus.on("tool", handler)
  onCleanup(() => {
    bus.off("tool", handler)
  })
  return (
    <ModalWrapper name="batchRename" title="home.toolbar.batch_rename">
      <div>Batch rename functionality placeholder</div>
    </ModalWrapper>
  )
}
