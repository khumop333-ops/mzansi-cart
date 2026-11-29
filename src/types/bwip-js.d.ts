declare module "bwip-js" {
  export interface RenderOptions {
    bcid: string;
    text: string;
    scale?: number;
    scaleX?: number;
    scaleY?: number;
    height?: number;
    width?: number;
    includetext?: boolean;
    textxalign?: "offleft" | "left" | "center" | "right" | "offright" | "justify";
    eclevel?: "L" | "M" | "Q" | "H";
    paddingwidth?: number;
    paddingheight?: number;
    backgroundcolor?: string;
    barcolor?: string;
    textcolor?: string;
  }

  export function toSVG(options: RenderOptions): string;
  export function toCanvas(
    canvas: HTMLCanvasElement,
    options: RenderOptions
  ): HTMLCanvasElement;

  const bwipjs: {
    toSVG: typeof toSVG;
    toCanvas: typeof toCanvas;
  };
  export default bwipjs;
}
