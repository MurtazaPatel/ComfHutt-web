/** Google's own mark, in its own colours. */
export function GoogleMark() {
  // eslint-disable-next-line @next/next/no-img-element -- a drawing of under 1 KB, the same at every size
  return <img src="/google-mark.svg" alt="" width={18} height={18} className="h-[18px] w-[18px] shrink-0" />;
}
