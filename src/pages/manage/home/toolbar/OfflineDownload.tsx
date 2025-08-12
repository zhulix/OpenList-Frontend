import { createDisclosure } from "@hope-ui/solid"
import { onCleanup } from "solid-js"
import { ModalWrapper } from "./ModalWrapper"
import { bus } from "~/utils"

export const OfflineDownload = () => {
  const { isOpen, onOpen, onClose } = createDisclosure()
  const handler = (name: string) => {
    if (name === "offline_download") {
      onOpen()
    }
  }
  bus.on("tool", handler)
  onCleanup(() => {
    bus.off("tool", handler)
  })
  return (
    <ModalWrapper name="offline_download" title="home.toolbar.offline_download">
      <div>Offline download functionality placeholder</div>
    </ModalWrapper>
  )
}
