import {
  createEffect,
  createMemo,
  lazy,
  Match,
  on,
  onCleanup,
  Switch,
} from "solid-js"
import { useT } from "~/hooks"
import { layout, objStore } from "~/store"
import { ObjType } from "~/types"
import { bus } from "~/utils"

const ListLayout = lazy(() => import("./ManageList"))
const GridLayout = lazy(() => import("./ManageGrid"))
const ImageLayout = lazy(() => import("./Images"))
const Pager = lazy(() => import("./Pager"))
const Search = lazy(() => import("./Search"))
const ContextMenu = lazy(() =>
  import("./context-menu").then((m) => ({ default: m.ContextMenu })),
)

const ManageFolder = () => {
  const images = createMemo(() =>
    objStore.objs.filter((obj) => obj.type === ObjType.IMAGE),
  )

  let dynamicGallery: any
  const initGallery = async () => {
    const { default: lightGallery } = await import("lightgallery")
    const { default: lgZoom } = await import("lightgallery/plugins/zoom")
    const { default: lgThumbnail } = await import(
      "lightgallery/plugins/thumbnail"
    )
    const { default: lgRotate } = await import("lightgallery/plugins/rotate")
    const { default: lgAutoplay } = await import(
      "lightgallery/plugins/autoplay"
    )
    const { default: lgFullscreen } = await import(
      "lightgallery/plugins/fullscreen"
    )

    dynamicGallery = lightGallery(document.createElement("div"), {
      addClass: "lightgallery-container",
      dynamic: true,
      thumbnail: true,
      plugins: [lgZoom, lgThumbnail, lgRotate, lgAutoplay, lgFullscreen],
      dynamicEl: images().map((obj) => {
        // Use the correct link generation for manage context
        const raw = `${location.origin}/d${obj.name}`
        return {
          src: raw,
          thumb: obj.thumb === "" ? raw : obj.thumb,
          subHtml: `<h4>${obj.name}</h4>`,
        }
      }),
    })
  }

  createEffect(
    on(images, () => {
      dynamicGallery?.destroy()
      dynamicGallery = undefined
    }),
  )

  bus.on("gallery", (name) => {
    if (!dynamicGallery) {
      initGallery()
    }
    dynamicGallery?.openGallery(images().findIndex((obj) => obj.name === name))
  })

  onCleanup(() => {
    bus.off("gallery")
    dynamicGallery?.destroy()
  })

  const t = useT()
  return (
    <>
      <Switch>
        <Match when={layout() === "list"}>
          <ListLayout />
        </Match>
        <Match when={layout() === "grid"}>
          <GridLayout />
        </Match>
        <Match when={layout() === "image"}>
          <ImageLayout images={images()} />
        </Match>
      </Switch>
      <Pager />
      <Search />
      <ContextMenu />
    </>
  )
}

export default ManageFolder
