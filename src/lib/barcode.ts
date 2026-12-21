import "server-only";
import bwipjs from "bwip-js/node";

export function makeCode128Svg(code: string): string {
  return bwipjs.toSVG({
    bcid: "code128",
    text: code,
    scale: 2,
    height: 11,
    includetext: true,
    textxalign: "center",
    textsize: 10,
    backgroundcolor: "ffffff",
    paddingwidth: 4,
    paddingheight: 2,
  });
}

export function makeQrSvg(code: string): string {
  return bwipjs.toSVG({
    bcid: "qrcode",
    text: code,
    scale: 3,
    backgroundcolor: "ffffff",
    paddingwidth: 2,
    paddingheight: 2,
  });
}
