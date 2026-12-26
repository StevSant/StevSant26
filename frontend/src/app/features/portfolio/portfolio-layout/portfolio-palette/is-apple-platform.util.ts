/** Whether the keyboard has a Cmd key. Call it in the browser only. */
export function isApplePlatform(): boolean {
  return /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
}
