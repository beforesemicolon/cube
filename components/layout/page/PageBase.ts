import { BoxBase, type BoxProps } from '../box/BoxBase.js'

export type PageProps = BoxProps

/** Container sizing and surface properties for a page with one scrolling body. */
export abstract class PageBase<
    P extends PageProps = PageProps,
> extends BoxBase<P> {}
