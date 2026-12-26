import { FFmpeg } from "https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
import { toBlobURL } from "https://unpkg.com/@ffmpeg/util@0.12.1/dist/esm/index.js";

const $ = (id) => document.getElementById(id);
const input = $("videoInput");
const video = $("video");
const startInput = $("startTime");
const endInput = $("endTime");
const exportBtn = $("exportBtn");
const ffmpeg = new FFmpeg();
let selectedFile = null;
let objectUrl = null;
let engineReady = false;
let outputUrl = null;

function seconds(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}
function formatTime(value) {
  const n = Math.max(0, Math.floor(value || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}
function updateSummary() {
  if (!selectedFile) return;
  const start = seconds(startInput.value);
  const end = seconds(endInput.value);
  const valid = end > start && end <= (video.duration || Infinity);
  $("clipSummary").textContent = valid
    ? `Clip length: ${(end - start).toFixed(1)} seconds · ${formatTime(start)} → ${formatTime(end)}`
    : "Set an end time greater than the start time and within the video duration.";
  exportBtn.disabled = !valid || !engineReady;
}
function setProgress(percent, message) {
  $("progressWrap").hidden = false;
  $("progressBar").style.width = `${Math.max(0, Math.min(100, percent))}%`;
  $("progressText").textContent = message;
}
async function loadEngine() {
  if (engineReady) return;
  exportBtn.disabled = true;
  exportBtn.textContent = "Loading export engine…";
  try {
    const base = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm")
    });
    engineReady = true;
    exportBtn.textContent = "Export MP4";
    updateSummary();
  } catch (error) {
    console.error(error);
    exportBtn.textContent = "Engine failed — tap to retry";
    $("progressWrap").hidden = false;
    $("progressText").textContent = "Could not load FFmpeg. Check internet access and reload the page.";
  }
}
ffmpeg.on("progress", ({ progress }) => {
  setProgress(Math.round(progress * 100), `Exporting… ${Math.round(progress * 100)}%`);
});
ffmpeg.on("log", ({ message }) => {
  if (message.includes("frame=")) $("progressText").textContent = "Encoding video…";
});

input.addEventListener("change", () => {
  const file = input.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("video/")) {
    alert("Please choose a video file.");
    return;
  }
  selectedFile = file;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  video.src = objectUrl;
  $("fileInfo").textContent = `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB`;
  $("durationLabel").textContent = "Reading video…";
  video.onloadedmetadata = () => {
    startInput.value = "0";
    endInput.value = video.duration.toFixed(1);
    $("durationLabel").textContent = `${video.duration.toFixed(1)} sec`;
    $("setStartBtn").disabled = false;
    $("setEndBtn").disabled = false;
    updateSummary();
    loadEngine();
  };
});
startInput.addEventListener("input", updateSummary);
endInput.addEventListener("input", updateSummary);
$("setStartBtn").addEventListener("click", () => {
  startInput.value = video.currentTime.toFixed(1);
  updateSummary();
});
$("setEndBtn").addEventListener("click", () => {
  endInput.value = video.currentTime.toFixed(1);
  updateSummary();
});
exportBtn.addEventListener("click", async () => {
  if (!selectedFile) return;
  if (!engineReady) return loadEngine();
  const start = seconds(startInput.value);
  const end = seconds(endInput.value);
  if (end <= start || end > video.duration) return updateSummary();

  const safeName = ($("clipName").value.trim() || "my-clip")
    .replace(/[^a-z0-9-_]/gi, "-").slice(0, 60);
  const extension = (selectedFile.name.split(".").pop() || "mp4").toLowerCase();
  const inputName = `source.${extension}`;
  const outputName = `${safeName}.mp4`;
  exportBtn.disabled = true;
  $("downloadLink").hidden = true;
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  setProgress(0, "Preparing video…");

  try {
    const bytes = new Uint8Array(await selectedFile.arrayBuffer());
    await ffmpeg.writeFile(inputName, bytes);
    const duration = end - start;
    const result = await ffmpeg.exec([
      "-ss", String(start),
      "-i", inputName,
      "-t", String(duration),
      "-map", "0:v:0?",
      "-map", "0:a:0?",
      "-c:v", "libx264",
      "-preset", "ultrafast",
      "-crf", "23",
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      "-pix_fmt", "yuv420p",
      outputName
    ]);
    if (result !== 0) throw new Error(`FFmpeg exited with code ${result}`);
    const data = await ffmpeg.readFile(outputName);
    const blob = new Blob([data.buffer], { type: "video/mp4" });
    outputUrl = URL.createObjectURL(blob);
    const link = $("downloadLink");
    link.href = outputUrl;
    link.download = outputName;
    link.hidden = false;
    link.textContent = `Download ${outputName} · ${(blob.size / (1024 * 1024)).toFixed(1)} MB`;
    setProgress(100, "Export complete.");
  } catch (error) {
    console.error(error);
    setProgress(0, `Export failed: ${error.message || "Unknown error"}. Try a shorter or smaller video.`);
  } finally {
    try { await ffmpeg.deleteFile(inputName); } catch {}
    try { await ffmpeg.deleteFile(outputName); } catch {}
    exportBtn.disabled = false;
    updateSummary();
  }
});

// Drag-and-drop support
const dropZone = $("dropZone");
["dragenter", "dragover"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.add("dragging");
}));
["dragleave", "drop"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.remove("dragging");
}));
dropZone.addEventListener("drop", event => {
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event("change"));
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
}
