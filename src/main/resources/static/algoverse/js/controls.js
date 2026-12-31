
export function createPlaybackControls(callbacks) {
    const {
        onRun,
        onPause,
        onNext,
        onPrevious,
        onReset
    } = callbacks;

    document.getElementById("runBtn").addEventListener("click", onRun);
    document.getElementById("pauseBtn").addEventListener("click", onPause);
    document.getElementById("nextBtn").addEventListener("click", onNext);
    document.getElementById("previousBtn").addEventListener("click", onPrevious);
    document.getElementById("resetBtn").addEventListener("click", onReset);

    const speed = document.getElementById("speed");
    const speedValue = document.getElementById("speedValue");

    speed.addEventListener("input", () => {
        const multiplier = Number(speed.value);

        speedValue.textContent = `${multiplier}x`;

        if (callbacks.onSpeedChange) {
            callbacks.onSpeedChange(multiplier);
        }
    });
}
