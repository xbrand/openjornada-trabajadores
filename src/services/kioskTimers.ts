export function createKioskTimers(onIdle: () => void, onRecordTimeout: () => void) {
  let idleTimer: ReturnType<typeof setTimeout>;
  let recordTimer: ReturnType<typeof setTimeout> | undefined;

  return {
    resetIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(onIdle, 60_000);
    },
    startRecordTimeout() {
      clearTimeout(recordTimer);
      recordTimer = setTimeout(onRecordTimeout, 5_000);
    },
    continueAfterRecord() {
      clearTimeout(recordTimer);
      recordTimer = undefined;
    },
    clear() {
      clearTimeout(idleTimer);
      clearTimeout(recordTimer);
    },
  };
}
