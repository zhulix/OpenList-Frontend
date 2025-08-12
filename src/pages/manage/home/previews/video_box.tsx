import {
  Flex,
  VStack,
  Image,
  Anchor,
  Tooltip,
  HStack,
  Switch,
  Icon,
  IconButton,
} from "@hope-ui/solid"
import { For, JSXElement, createSignal, createMemo } from "solid-js"
import { useRouter, useLink, useT } from "~/hooks"
import { objStore } from "~/store"
import { ObjType } from "~/types"
import { convertURL, getPlatform } from "~/utils"
import Artplayer from "artplayer"
import { SelectWrapper } from "~/components"
import { BsArrowRight } from "solid-icons/bs"

Artplayer.PLAYBACK_RATE = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]

export const players: {
  icon: string
  name: string
  scheme: string
  platforms: string[]
}[] = [
  {
    icon: "iina",
    name: "IINA",
    scheme: "iina://weblink?url=$edurl",
    platforms: ["MacOS"],
  },
  {
    icon: "potplayer",
    name: "PotPlayer",
    scheme: "potplayer://$durl",
    platforms: ["Windows"],
  },
  {
    icon: "vlc",
    name: "VLC",
    scheme: "vlc://$durl",
    platforms: ["Windows", "MacOS", "Linux", "Android", "iOS"],
  },
  {
    icon: "nplayer",
    name: "nPlayer",
    scheme: "nplayer-$durl",
    platforms: ["iOS"],
  },
  {
    icon: "infuse",
    name: "Infuse 7",
    scheme: "infuse://x-callback-url/play?url=$edurl",
    platforms: ["iOS", "MacOS"],
  },
  {
    icon: "mxplayer",
    name: "MX Player",
    scheme:
      "intent:$durl#Intent;package=com.mxtech.videoplayer.ad;S.title=$name;end",
    platforms: ["Android"],
  },
  {
    icon: "mxplayer-pro",
    name: "MX Player Pro",
    scheme:
      "intent:$durl#Intent;package=com.mxtech.videoplayer.pro;S.title=$name;end",
    platforms: ["Android"],
  },
]

export const VideoBox = (props: {
  children: JSXElement
  onAutoNextChange?: (autoNext: boolean) => void
}) => {
  const { rawLink } = useLink()
  const { searchParams } = useRouter()
  const t = useT()
  const [autoNext, setAutoNext] = createSignal(false)
  const [currentIndex, setCurrentIndex] = createSignal(0)

  const videos = createMemo(() => {
    return objStore.objs.filter((obj) => obj.type === ObjType.VIDEO)
  })

  const currentVideo = createMemo(() => {
    const index = currentIndex()
    return videos()[index] || objStore.obj
  })

  const nextVideo = () => {
    const nextIndex = (currentIndex() + 1) % videos().length
    setCurrentIndex(nextIndex)
  }

  const prevVideo = () => {
    const prevIndex = (currentIndex() - 1 + videos().length) % videos().length
    setCurrentIndex(prevIndex)
  }

  const platform = getPlatform()
  const availablePlayers = createMemo(() =>
    players.filter((player) => player.platforms.includes(platform)),
  )

  return (
    <VStack w="$full" spacing="$2">
      {props.children}
      <HStack w="$full" justifyContent="space-between" flexWrap="wrap">
        <HStack spacing="$2">
          <Switch
            checked={autoNext()}
            onChange={(e) => {
              const checked = e.target.checked
              setAutoNext(checked)
              props.onAutoNextChange?.(checked)
            }}
          >
            {t("home.preview.auto_next")}
          </Switch>
          <SelectWrapper
            value={currentVideo().name}
            onChange={(name) => {
              const index = videos().findIndex((v) => v.name === name)
              if (index !== -1) setCurrentIndex(index)
            }}
            options={videos().map((video) => ({
              value: video.name,
              label: video.name,
            }))}
          />
        </HStack>
        <HStack spacing="$2">
          <IconButton
            aria-label="Previous video"
            icon={<BsArrowRight style={{ transform: "rotate(180deg)" }} />}
            onClick={prevVideo}
            disabled={videos().length <= 1}
          />
          <IconButton
            aria-label="Next video"
            icon={<BsArrowRight />}
            onClick={nextVideo}
            disabled={videos().length <= 1}
          />
        </HStack>
      </HStack>
      <Flex gap="$2" flexWrap="wrap">
        <For each={availablePlayers()}>
          {(player) => (
            <Tooltip label={player.name}>
              <Anchor
                href={convertURL(player.scheme, {
                  raw_url: "",
                  name: currentVideo().name,
                  d_url: rawLink(currentVideo(), true),
                })}
              >
                <Image
                  boxSize="$8"
                  src={`${window.__dynamic_base__}/images/${player.icon}.webp`}
                />
              </Anchor>
            </Tooltip>
          )}
        </For>
      </Flex>
    </VStack>
  )
}
