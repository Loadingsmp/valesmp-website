const KEY = "valesmp-animations";

export const calm = () => localStorage.getItem(KEY) === "off";

export function setCalm(off: boolean) {
  localStorage.setItem(KEY, off ? "off" : "on");
  location.reload();
}
