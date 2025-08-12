import { IconButton } from "@hope-ui/solid"
import { createSignal, onCleanup, onMount, Show } from "solid-js"
import { FiArrowUp } from "solid-icons/fi"
import { getMainColor } from "~/store"

export const BackTop = () => {
  const [show, setShow] = createSignal(false)

  const handleScroll = () => {
    setShow(window.scrollY > 300)
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  onMount(() => {
    window.addEventListener("scroll", handleScroll)
    onCleanup(() => {
      window.removeEventListener("scroll", handleScroll)
    })
  })

  return (
    <Show when={show()}>
      <IconButton
        pos="fixed"
        bottom="$20"
        right="$4"
        colorScheme="primary"
        bgColor={getMainColor()}
        icon={<FiArrowUp />}
        onClick={scrollToTop}
        aria-label="Back to top"
        size="lg"
        rounded="$full"
        shadow="$lg"
        zIndex="$overlay"
      />
    </Show>
  )
}
