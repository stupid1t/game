export function watchGamepadStatus(pill, text) {
  let lastConnected = false;

  function setConnected(connected, label = "手柄等待连接") {
    if (connected === lastConnected && connected) return;
    lastConnected = connected;
    pill.classList.toggle("is-connected", connected);
    text.textContent = connected ? "Xbox 手柄已连接" : label;
  }

  function poll() {
    if (!navigator.getGamepads) return;
    const pads = Array.from(navigator.getGamepads()).filter(Boolean);
    setConnected(pads.length > 0);
  }

  window.addEventListener("gamepadconnected", (event) => {
    setConnected(true);
    text.textContent = event.gamepad.id.toLowerCase().includes("xbox")
      ? "Xbox 手柄已连接"
      : "手柄已连接";
  });
  window.addEventListener("gamepaddisconnected", () => {
    setConnected(false, "手柄已断开，重新按按钮连接");
  });

  poll();
  const timer = window.setInterval(poll, 1200);
  return {
    refresh: poll,
    destroy() { window.clearInterval(timer); }
  };
}
