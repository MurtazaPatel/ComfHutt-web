import { Fragment } from "react";

/** A GujRERA registration, which may break only after a slash or a space where there is room, so no date in it is cut in two. Copied, it is unchanged. */
export function Registration({ code }: { code: string }) {
  return code.split("/").map((part, index) => <Fragment key={index}>{index > 0 && <>/<wbr /></>}{part}</Fragment>);
}
