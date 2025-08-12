import { Button, ModalBody, ModalFooter } from "@hope-ui/solid"
import { useT } from "~/hooks"

const PackageDownload = (props: { onClose: () => void }) => {
  const t = useT()

  return (
    <>
      <ModalBody>
        <div>Package download functionality placeholder</div>
      </ModalBody>
      <ModalFooter display="flex" gap="$2">
        <Button onClick={props.onClose} colorScheme="neutral">
          {t("global.cancel")}
        </Button>
        <Button colorScheme="primary">{t("global.confirm")}</Button>
      </ModalFooter>
    </>
  )
}

export default PackageDownload
