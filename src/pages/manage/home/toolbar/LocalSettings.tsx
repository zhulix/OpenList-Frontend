import { createDisclosure } from "@hope-ui/solid"
import { onCleanup } from "solid-js"
import { ModalWrapper } from "./ModalWrapper"
import { bus } from "~/utils"

export const LocalSettings = () => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const handler = (name: string) => {
    if (name === "local_settings") {
      onOpen()
    }
  }
  bus.on("tool", handler)
  onCleanup(() => {
    bus.off("tool", handler)
  })
  return (
    <ModalWrapper name="local_settings" title="home.toolbar.local_settings">
      <div>Local settings functionality placeholder</div>
    </ModalWrapper>
  )
}
